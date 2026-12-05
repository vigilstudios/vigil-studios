'use client';
/* eslint-disable @next/next/no-img-element -- Signed uploads and website-owned static media keep their registered origin. */
import {useEffect,useRef,useState} from 'react';
import {Upload} from 'tus-js-client';
import {ArrowUp,ArrowDown,PenLine,CheckCircle2,FilePenLine,Archive,Plus,MoreHorizontal,Star} from 'lucide-react';
import {ContentEntryEditor} from './ContentEntryEditor';
import {contentIcons,contentDescriptions,contentNoun} from './content-ui';
import {FeaturedSlots} from './FeaturedSlots';
import {assignFeaturedSlot,featuredSlots,featuredIssues,type FeaturedPolicy} from '@/lib/vigil/content/featured';
import type {ContentLibraryServices} from './ContentMediaPicker';
import {ContentLibraryControls,type LibraryFilter,type LibraryLayout} from './ContentLibraryControls';
import {useDraftGuard} from './DraftNavigation';
import {contentPreviewUrl} from '@/lib/vigil/content/preview';
import {draftRecordIds,sameContent,savedDraftRecords} from '@/lib/vigil/content/drafts';
import {saveContentCollection} from '@/lib/vigil/actions/content';
import {payloadSchemas,type ContentModule,type ContentRecord,type ContentMedia} from '@/lib/vigil/content/contract';
export type HubCollection={id:string;key:string;module:ContentModule;label:string;records:ContentRecord[];publishedRecords?:ContentRecord[];revision:number;publishedRevision:number|null;editableFields?:string[];featuredPolicy?:FeaturedPolicy|null;maxMedia?:number;hasDetailLinks?:boolean;deliveryPending?:boolean;primaryMediaOnly?:boolean};
export type EditorMediaServices={upload:(file:File)=>Promise<{media:ContentMedia;url:string}>;library:ContentLibraryServices};
function newEntry(id:string,module:Exclude<ContentModule,'blog'>):ContentRecord {
 const data=payloadSchemas[module].parse(module==='testimonials'?{title:'',quote:'',attribution:''}:module==='faq'?{title:'',answer:''}:{title:''});
 return {id,slug:`entry-${id.slice(0,8)}`,data,deleted:false,featured:false};
}
export function CollectionEditor({collection,website,canWrite,previews,persist=saveContentCollection,mediaServices,initialActive,initialNewProduct}:{collection:HubCollection;website:string;canWrite:boolean;previews:Record<string,string>;persist?:typeof saveContentCollection;mediaServices?:EditorMediaServices;initialActive?:string;initialNewProduct?:string}){
 const initialPublished=collection.publishedRecords??(collection.publishedRevision===null?[]:collection.records);
 const [quickProduct,setQuickProduct]=useState(canWrite&&collection.module==='products'?initialNewProduct:undefined);
 const [records,setRecords]=useState(()=>quickProduct?[newEntry(quickProduct,'products'),...collection.records]:collection.records),[savedRecords,setSavedRecords]=useState(collection.records),[publishedRecords,setPublishedRecords]=useState(initialPublished),[revision,setRevision]=useState(collection.revision),[loadedRevision,setLoadedRevision]=useState(collection.revision),[active,setActive]=useState<string|null>(quickProduct??initialActive??null),[search,setSearch]=useState(''),[filter,setFilter]=useState<LibraryFilter>('all'),[view,setView]=useState<LibraryLayout>('table'),[message,setMessage]=useState(''),[error,setError]=useState(''),[pending,setPending]=useState(false),[uploading,setUploading]=useState(false),[uploadedPreviews,setMediaPreviews]=useState<Record<string,string>>({}),[touched,setTouched]=useState(false),[confirmUnpublish,setConfirmUnpublish]=useState(false);
 const mediaPreviews={...uploadedPreviews,...previews};
 const editorDialog=useRef<HTMLDialogElement>(null),unpublishDialog=useRef<HTMLDialogElement>(null);
 const contentModule=collection.module as Exclude<ContentModule,'blog'>,current=records.find(r=>r.id===active);
 const {single:entryLabel,plural:entriesLabel}=contentNoun(contentModule),CollectionIcon=contentIcons[contentModule];
 const dirty=!sameContent(records,savedRecords),changedIds=draftRecordIds(records,publishedRecords),drafts=savedDraftRecords(savedRecords,publishedRecords),unsavedIds=draftRecordIds(records,savedRecords);
 const isDraft=(row:ContentRecord)=>filter==='drafts'||changedIds.has(row.id)||unsavedIds.has(row.id);
 const changeCount=new Set([...changedIds,...unsavedIds]).size;
 const quickAdd=Boolean(quickProduct&&active===quickProduct);
 const featurePolicy=collection.featuredPolicy??null,slots=featurePolicy?featuredSlots(records,featurePolicy):[],featureError=featuredIssues(records,featurePolicy,true)[0];
 function selectFeature(position:number,id:string|null){if(featurePolicy){change(assignFeaturedSlot(records,featurePolicy,position,id));setError('');}}
 // Accept refreshed server data only when local edits are clean; stale saves still use their original revision.
 if(collection.revision!==loadedRevision&&!dirty&&!pending){setLoadedRevision(collection.revision);setRevision(collection.revision);setRecords(collection.records);setSavedRecords(collection.records);setPublishedRecords(collection.publishedRecords??[]);}
 useEffect(()=>{if(active&&editorDialog.current&&!editorDialog.current.open)editorDialog.current.showModal();},[active]);
 useEffect(()=>{if(confirmUnpublish&&!unpublishDialog.current?.open)unpublishDialog.current?.showModal();else if(!confirmUnpublish&&unpublishDialog.current?.open)unpublishDialog.current.close();},[confirmUnpublish]);
 function change(next:ContentRecord[]){setRecords(next);setTouched(true);setMessage('');}
 function closeEditor(discardNew=true){
  editorDialog.current?.close();setActive(null);
  if(quickAdd){
   if(discardNew)setRecords(savedRecords);
   setQuickProduct(undefined);setTouched(false);
   window.history.replaceState(null,'',window.location.pathname);
  }
 }
 function update(id:string,patch:Partial<ContentRecord>){change(records.map(r=>r.id===id?{...r,...patch}:r));}
 function field(name:string,value:unknown){if(current)update(current.id,{data:{...current.data,[name]:value} as ContentRecord['data']});}
 function move(id:string,by:number){const index=records.findIndex(r=>r.id===id),target=index+by;if(target<0||target>=records.length)return;const next=[...records];[next[index],next[target]]=[next[target],next[index]];change(next);}
 function add(){const entry=newEntry(crypto.randomUUID(),contentModule);change([entry,...records]);setActive(entry.id);setFilter('all');}
 async function save(intent:'draft'|'publish'|'unpublish'|'trash',next=records):Promise<boolean>{
  if(pending||uploading){setError('Finish the current save or upload before continuing.');return false;}
  if(quickAdd&&current?.data.title.trim()&&'media' in current.data&&current.data.media.some(item=>item.type==='image'&&!item.alt.trim())){
   const title=current.data.title.trim();
   const media=current.data.media.map(item=>item.type==='image'&&!item.alt.trim()?{...item,alt:title}:item);
   next=next.map(row=>row.id===current.id?{...current,data:{...current.data,media}}:row);
  }
  if(intent==='draft'&&sameContent(next,savedRecords))return true;
  if(intent==='publish'&&collection.deliveryPending){setError('Vigil needs to connect this collection to your website before it can be published. Your drafts are kept.');return false;}
  if(intent==='publish'&&featureError){setError(featureError);return false;}
  setError('');setPending(true);
  try{const result=await persist(collection.id,revision,next,intent);if(!result.ok){setError(result.error);return false;}setRevision(result.data.revision);setSavedRecords(next);if(quickAdd)setRecords(next);
   if(intent==='publish'){setPublishedRecords(next);setTouched(false);setMessage('Published. Your website will show these changes on its next load.');}
   else if(intent==='unpublish'){setPublishedRecords([]);setTouched(false);setMessage('Collection unpublished. Your saved entries are kept as drafts.');}
   else if(intent==='trash'){setPublishedRecords(old=>old.filter(r=>!next.some(n=>n.id===r.id&&n.deleted)));setMessage('Moved to Trash.');}
   else setMessage('Draft saved. Your published website is unchanged.');
   return true;
  }catch{setError('Content could not be saved. Your changes are still here. Try again.');return false;}finally{setPending(false);}
 }
 useDraftGuard({when:canWrite&&(dirty||touched&&!quickAdd&&changeCount>0||uploading||pending),busy:uploading||pending,mode:quickAdd?'save':undefined,save:()=>save('draft'),publish:quickAdd?undefined:()=>save('publish'),discard:()=>{setRecords(savedRecords);setTouched(false);},release:()=>setTouched(false)});
 async function upload(file:File,poster=false,target=0){
  if(!current)return false;if(contentModule==='team'&&!file.type.startsWith('image/')){setError('Choose a photo for this team member.');return false;}setError('');setUploading(true);
  try{
   let value:{media:ContentMedia;url:string};
   if(mediaServices)value=await mediaServices.upload(file);
   else if(file.type.startsWith('image/')){const form=new FormData();form.set('image',file);const response=await fetch(`/api/content/${website}/uploads?collection=${collection.id}`,{method:'POST',body:form});const data=await response.json();if(!response.ok)throw new Error(data.error);value=data;}
   else{const response=await fetch(`/api/content/${website}/uploads?collection=${collection.id}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:file.name,type:file.type,size:file.size})});const reservation=await response.json();if(!response.ok)throw new Error(reservation.error);
    await new Promise<void>((resolve,reject)=>{const upload=new Upload(file,{endpoint:reservation.endpoint,headers:{'x-signature':reservation.token,apikey:reservation.anonKey},chunkSize:6*1024*1024,retryDelays:[0,1000,3000,5000],uploadDataDuringCreation:true,removeFingerprintOnSuccess:true,metadata:{bucketName:'content-media',objectName:reservation.path,contentType:file.type,cacheControl:'60'},onError:reject,onProgress:(sent,total)=>setMessage(`Uploading video: ${Math.round(sent/total*100)}%`),onSuccess:()=>resolve()});upload.start();});
    const completed=await fetch(`/api/content/${website}/uploads?collection=${collection.id}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:reservation.id})});const data=await completed.json();if(!completed.ok)throw new Error(data.error);value=data;
   }
   attach(value.media,value.url,poster,target);setMessage(quickAdd?'Photo added.':poster?'Poster ready. Save or publish your post to keep it.':'Upload ready. Add its description, then save.');return true;
  }catch(failure){setError(failure instanceof Error?failure.message:'Upload failed. Try again.');return false;}finally{setUploading(false);}
 }
 function attach(item:ContentMedia,url:string,poster=false,target=0){
  if(!current)return;setMediaPreviews(v=>({...v,[item.id!]:url}));const media='media' in current.data?current.data.media:[];
  if(poster){const index=target;if(media[index]?.type!=='video')return;field('media',media.map((m,i)=>i===index?{...m,posterId:item.id,poster:''}:m));}
  else if(!media.some(m=>m.id&&m.id===item.id)){if(collection.maxMedia!==1&&media.length>=(collection.maxMedia??30)){setError('Remove a media item before adding another.');return;}field('media',collection.maxMedia===1?[item]:[...media,item]);}
 }
 const source=filter==='drafts'?drafts:records;
 const shown=source.filter(r=>filter==='trash'?r.deleted:!r.deleted).filter(r=>`${r.data.title} ${description(r)} ${'category' in r.data?r.data.category:''}`.toLowerCase().includes(search.toLowerCase()));
 const thumbnail=(row:ContentRecord)=>{const media='media' in row.data?row.data.media[0]:undefined;const src=media&&contentPreviewUrl(mediaPreviews,media.type==='video'?media.poster:media.src,media.type==='video'?media.posterId:media.id);return src?<img src={src} alt="" loading="lazy"/>:contentModule==='team'?<span className="library-person-initials" aria-hidden>{row.data.title.split(/\s+/).map(word=>word[0]).slice(0,2).join('')}</span>:<span className="library-thumbnail-placeholder" aria-hidden><CollectionIcon size={20}/></span>;};
 const rowStatus=(row:ContentRecord)=>row.deleted?'In trash':isDraft(row)?'Draft':'Published';
 const manage=(row:ContentRecord)=><div className="library-row-actions"><button type="button" disabled={pending||uploading} aria-label={`${canWrite?'Edit':'View'} ${row.data.title||entryLabel}`} onClick={()=>{setActive(row.id);}}><span className="hub-edit-label">{canWrite?`Edit ${entryLabel}`:`Open ${entryLabel}`}</span><PenLine size={14} aria-hidden/></button>{canWrite&&<details><summary aria-label={`More actions for ${row.data.title||entryLabel}`}><MoreHorizontal size={18}/></summary><div className="library-more-actions"><button type="button" disabled={pending||uploading||records.indexOf(records.find(r=>r.id===row.id)!)===0} onClick={()=>move(row.id,-1)}><ArrowUp size={14} aria-hidden/>Move up</button><button type="button" disabled={pending||uploading||records.findIndex(r=>r.id===row.id)===records.length-1} onClick={()=>move(row.id,1)}><ArrowDown size={14} aria-hidden/>Move down</button><button type="button" disabled={pending||uploading} onClick={()=>{const next=records.map(r=>r.id===row.id?{...r,deleted:filter!=='trash'}:r);change(next);setActive(null);void save(filter==='trash'?'draft':'trash',next);}}>{filter==='trash'?`Restore ${entryLabel}`:'Move to Trash'}</button></div></details>}</div>;
 return <div className="hub-collection hub-surface">
  {collection.deliveryPending&&<p className="hub-featured-notice" role="status">Your onboarding {contentModule==='team'?'team profiles and portraits':'items and images'} are saved here. You can edit drafts; Vigil will connect them to the delivered website before publishing.</p>}
  {collection.primaryMediaOnly&&<p className="hub-description">This website section displays the first image for each item. Additional images stay attached to the item in your library.</p>}
  <div className="library-heading"><div className="hub-collection-identity"><span className="hub-collection-icon"><CollectionIcon size={20} aria-hidden/></span><div><h2>{collection.label}</h2><p className="hub-description">{filter==='drafts'?'Saved drafts stay private until you publish.':filter==='trash'?`Restore removed ${entriesLabel} whenever you need them.`:contentDescriptions[contentModule]}</p></div></div>{canWrite&&<button type="button" className="hub-primary" disabled={pending||uploading} onClick={add}><Plus size={16}/>{entryLabel==='post'?'Add a post':`Add ${entryLabel}`}</button>}</div>
  <ContentLibraryControls entryLabel={entryLabel} entriesLabel={entriesLabel} filter={filter} onFilter={setFilter} drafts={drafts.length} trash={records.filter(r=>r.deleted).length} search={search} onSearch={setSearch} layout={view} onLayout={setView}/>
  {canWrite&&changeCount>0&&<div className="hub-changes-bar"><div><strong>{changeCount} unpublished {changeCount===1?'change':'changes'}</strong><p>{dirty?'New changes are not saved yet.':'Your drafts are saved. The published website is unchanged.'}</p></div><div className="hub-actions"><button type="button" disabled={pending||uploading||!dirty} onClick={()=>void save('draft')}>Save drafts</button><button type="button" className="hub-primary" disabled={pending||uploading||collection.deliveryPending} onClick={()=>void save('publish')}>Publish changes ({changeCount})</button></div></div>}
  {featurePolicy&&<FeaturedSlots records={records} policy={featurePolicy} previews={mediaPreviews} disabled={!canWrite||pending||uploading} onSelect={selectFeature}/>}
  {featurePolicy&&featureError&&<p className="hub-featured-notice" role="status">{featureError}</p>}
  {(pending||message)&&<p className="hub-status" role="status">{pending?'Saving…':message}</p>}{error&&<p className="hub-error" role="alert">{error}</p>}
  {!shown.length?<div className="hub-empty"><CollectionIcon size={28} aria-hidden/>{search?`No ${entriesLabel} match your search.`:filter==='drafts'?`No saved drafts yet. Edit ${/^[aeiou]/i.test(entryLabel)?'an':'a'} ${entryLabel} and choose Save draft to keep changes here.`:filter==='trash'?'Trash is empty.':`Add your first ${entryLabel} when you’re ready.`}</div>:view==='table'?<div className="library-table-wrap"><table className="library-table"><caption className="sr-only">{collection.label} entries</caption><thead><tr><th>{entryLabel[0].toUpperCase()+entryLabel.slice(1)}</th><th>Status</th><th>{contentModule==='team'?'Role':'Category'}</th><th><span className="sr-only">Manage</span></th></tr></thead><tbody>{shown.map(row=><tr key={row.id} className={isDraft(row)?'library-draft-row':''}><td><div className="library-record"><div className="library-thumbnail">{thumbnail(row)}</div><div><button type="button" className="library-title" disabled={pending||uploading} onClick={()=>setActive(row.id)}>{row.data.title||`Untitled ${entryLabel}`}{row.featured&&<Star size={12} aria-label="Featured" className="hub-featured-star"/>}</button><p className="library-description">{description(row)}</p><span className="library-mobile-status">{rowStatus(row)}</span>{'placeholder' in row.data&&row.data.placeholder&&<p className="library-placeholder-note">Review placeholder</p>}</div></div></td><td><span className={`library-pill ${rowStatus(row)==='Draft'?'library-pill-draft':''}`}>{rowStatus(row)==='Published'?<CheckCircle2 size={13}/>:rowStatus(row)==='Draft'?<FilePenLine size={13}/>:<Archive size={13}/>} {rowStatus(row)}</span>{unsavedIds.has(row.id)&&rowStatus(row)==='Draft'&&filter!=='drafts'&&<span className="library-unsaved">Unsaved changes</span>}</td><td>{contentModule==='team'&&'role' in row.data?row.data.role||'—':'category' in row.data?row.data.category||'—':row.featured?'Featured':'—'}</td><td>{manage(row)}</td></tr>)}</tbody></table></div>:<div className="library-feed">{shown.map(row=><article className={`hub-entry hub-entry-${contentModule} ${isDraft(row)?'hub-entry-draft':''}`} key={row.id}>{rowStatus(row)==='Draft'&&<span className="library-pill library-pill-draft library-corner-pill">Draft</span>}{'media' in row.data&&row.data.media[0]?thumbnail(row):['gallery','portfolio','products'].includes(contentModule)?<div className="hub-entry-placeholder" aria-hidden><CollectionIcon size={28}/></div>:null}<div className="hub-entry-copy"><h3>{row.data.title||`Untitled ${entryLabel}`}</h3>{'category' in row.data&&<p>{row.data.category}</p>}<p className="line-clamp-3">{description(row)}</p>{'placeholder' in row.data&&row.data.placeholder&&<p>Review placeholder</p>}{row.featured&&<p>Featured{featurePolicy?` · Position ${slots.findIndex(r=>r?.id===row.id)+1}`:''}</p>}{unsavedIds.has(row.id)&&rowStatus(row)==='Draft'&&filter!=='drafts'&&<p>Unsaved changes</p>}</div><div className="hub-entry-actions">{manage(row)}</div></article>)}</div>}
  {canWrite&&publishedRecords.some(r=>!r.deleted)&&<details className="hub-publication-options"><summary>Publication options</summary><p>Unpublishing removes this entire collection from your website. Saved content is kept.</p><button type="button" disabled={pending||uploading||dirty} onClick={()=>setConfirmUnpublish(true)}>Unpublish entire collection</button></details>}
  <dialog ref={unpublishDialog} className="hub-form" aria-label="Unpublish collection" onCancel={()=>setConfirmUnpublish(false)}><h3>Unpublish {collection.label}?</h3><p>All published {entriesLabel} in this collection will be removed from your website. Your saved content is kept as drafts.</p><div className="hub-actions"><button type="button" disabled={pending} onClick={()=>setConfirmUnpublish(false)}>Keep published</button><button type="button" disabled={pending} onClick={()=>void save('unpublish').then(ok=>{if(ok)setConfirmUnpublish(false);})}>Unpublish collection</button></div>{error&&<p role="alert" className="hub-error">{error}</p>}</dialog>
  {current&&<ContentEntryEditor key={current.id} collection={collection} current={current} website={website} dialogRef={editorDialog} canWrite={canWrite} pending={pending} uploading={uploading} dirty={dirty} isDraft={isDraft(current)} changes={changeCount} addingProduct={quickAdd} previews={mediaPreviews} featurePolicy={featurePolicy} slots={slots} mediaServices={mediaServices} message={message} error={error} onClose={closeEditor} onField={field} onSlug={slug=>update(current.id,{slug})} slugLocked={publishedRecords.some(r=>r.id===current.id&&!r.deleted)} onFeature={enabled=>{const next={...current,featured:enabled};delete next.featuredOrder;update(current.id,next);}} onSlot={selectFeature} onUpload={upload} onAttach={attach} onBusy={setUploading} onSave={async intent=>{
   if(quickAdd&&intent==='publish'&&changeCount!==1)return;
   if(await save(intent)&&quickAdd&&intent==='publish')closeEditor(false);
  }}/>}

 </div>;
}
function description(row:ContentRecord){return 'description' in row.data?row.data.description:'quote' in row.data?row.data.quote:'answer' in row.data?row.data.answer:'';}
