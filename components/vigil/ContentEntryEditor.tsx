'use client';
/* eslint-disable @next/next/no-img-element -- Authorized website-owned media keeps its registered source. */
import {useState,type ReactNode,type RefObject} from 'react';
import {AlignLeft,ArrowUpRight,Check,ChevronLeft,ChevronRight,Eye,FolderOpen,Globe,Image as ImageIcon,Info,Lock,Save,Star,Trash2,Upload as UploadIcon,X} from 'lucide-react';
import {contentPreviewUrl} from '@/lib/vigil/content/preview';
import type {ContentRecord,ContentMedia} from '@/lib/vigil/content/contract';
import type {FeaturedPolicy} from '@/lib/vigil/content/featured';
import {canFeatureRecord} from '@/lib/vigil/content/featured';
import type {HubCollection,EditorMediaServices} from './CollectionEditor';
import {ContentMediaPicker} from './ContentMediaPicker';
import {FileUploadButton} from './FileUploadButton';
import {VideoPosterPicker} from './VideoPosterPicker';
import {contentIcons,contentNoun} from './content-ui';

type Props={collection:HubCollection;current:ContentRecord;website:string;dialogRef:RefObject<HTMLDialogElement|null>;canWrite:boolean;pending:boolean;uploading:boolean;dirty:boolean;isDraft:boolean;changes:number;addingProduct?:boolean;previews:Record<string,string>;featurePolicy:FeaturedPolicy|null;slots:(ContentRecord|undefined)[];mediaServices?:EditorMediaServices;error:string;message:string;onClose:()=>void;onField:(name:string,value:unknown)=>void;onSlug:(value:string)=>void;slugLocked:boolean;onFeature:(enabled:boolean)=>void;onSlot:(position:number,id:string|null)=>void;onUpload:(file:File,poster?:boolean,target?:number)=>Promise<boolean>;onAttach:(media:ContentMedia,url:string,poster?:boolean,target?:number)=>void;onBusy:(busy:boolean)=>void;onSave:(intent:'draft'|'publish')=>void};
function Group({icon,title,caption,children}:{icon:ReactNode;title:string;caption?:string;children:ReactNode}){return <section className="hub-editor-section"><div className="hub-editor-section-heading"><span>{icon}</span><div><h4>{title}</h4>{caption&&<p>{caption}</p>}</div></div>{children}</section>;}
export function ContentEntryEditor({dialogRef,...p}:Props){
 const {collection,current,canWrite,pending,uploading,featurePolicy,slots}=p,kind=collection.module,Icon=contentIcons[kind],noun=contentNoun(kind).single;
 const [mediaIndex,setMediaIndex]=useState(0),[picker,setPicker]=useState<'media'|'poster'|null>(null),[frame,setFrame]=useState(false);
 const media='media' in current.data?current.data.media:[],index=Math.min(mediaIndex,Math.max(0,media.length-1)),selected=media[index],busy=pending||uploading;
 const editable=(name:string)=>!collection.editableFields||collection.editableFields.includes(name);
 const titleLabel=kind==='team'?'Full name':kind==='products'?'Product name':kind==='faq'?'Question':'Title';
 const fields=Object.entries(current.data).filter(([key])=>!['title','media','placeholder','tags','providerRef'].includes(key)&&(!p.addingProduct||key!=='link')&&editable(key));
 const longFields=fields.filter(([name])=>['description','quote','answer','context'].includes(name)),shortFields=fields.filter(([name])=>!['description','quote','answer','context'].includes(name));
 const labels:Record<string,string>={description:kind==='team'?'Short bio':'Description',category:'Category',collection:'Collection',quote:'Customer quote',attribution:'Customer name',role:'Role',company:'Company',context:'Context',brand:'Brand',link:'Website link',priceLabel:p.addingProduct?'Price':'Price display',answer:'Answer'};
 const preview=selected&&contentPreviewUrl(p.previews,selected.src,selected.id);
 function imageField(name:'alt'|'caption',value:string){p.onField('media',media.map((m,i)=>i===index?{...m,[name]:value}:m));}
 function moveImage(by:number){const target=index+by;if(target<0||target>=media.length)return;const next=[...media];[next[index],next[target]]=[next[target],next[index]];p.onField('media',next);setMediaIndex(target);setFrame(false);}
 function removeImage(){p.onField('media',media.filter((_,i)=>i!==index));setMediaIndex(Math.max(0,index-1));setFrame(false);setPicker(null);}
 function attachImage(item:ContentMedia,url:string){p.onAttach(item,url,picker==='poster',index);if(picker==='media'){const existing=media.findIndex(m=>m.id&&m.id===item.id);setMediaIndex(collection.maxMedia===1?0:existing>=0?existing:media.length);}}
 async function upload(file:File,poster=false){const ok=await p.onUpload(file,poster,index);if(ok){if(!poster)setMediaIndex(collection.maxMedia===1?0:media.length);setFrame(false);}return ok;}
 const hasMedia='media' in current.data&&editable('media');
 return <dialog ref={dialogRef} className={`hub-form hub-entry-editor ${p.isDraft?'hub-form-draft':''}`} aria-label={`Edit ${noun}`} aria-labelledby={`editor-${collection.id}-title`} onCancel={e=>{if(busy)e.preventDefault();else p.onClose();}}>
  <header className="hub-editor-header"><span className="hub-editor-icon"><Icon size={22} aria-hidden/></span><div><p className="hub-editor-eyebrow">{collection.label}</p><h3 id={`editor-${collection.id}-title`}>{p.addingProduct?'Add product':`${canWrite?'Edit':'View'} ${noun}`}</h3></div><button type="button" className="hub-icon-button" aria-label="Close editor" disabled={busy} onClick={p.onClose}><X size={20}/></button></header>
  <div className="hub-editor-scroll"><fieldset className={`hub-editor-grid ${hasMedia?'':'hub-editor-no-media'}`} disabled={!canWrite||busy}>
   <div className="hub-editor-main"><Group icon={<AlignLeft size={18}/>} title={kind==='team'?'Profile details':kind==='products'?'Product details':'Content details'} caption={kind==='team'?'Help customers get to know this person.':'What your customers will see on your website.'}>
    <div className="hub-editor-fields"><label className="hub-field hub-field-wide">{titleLabel}<input aria-label={titleLabel} value={current.data.title} maxLength={160} onChange={e=>p.onField('title',e.target.value)} placeholder={kind==='products'?'e.g. Studio headphones':kind==='team'?'e.g. Alex Morgan':undefined}/></label>
    {longFields.map(([name,value])=><label className="hub-field hub-field-wide" key={name}>{labels[name]??name}<textarea aria-label={labels[name]??name} value={String(value)} onChange={e=>p.onField(name,e.target.value)} rows={name==='description'?5:4}/>{name==='description'&&<span className="hub-field-hint">{kind==='team'?'A short introduction, experience or what they do.':'A clear description helps customers understand this item.'}</span>}</label>)}
    {shortFields.map(([name,value])=><label className={`hub-field ${name==='link'?'hub-field-wide':''}`} key={name}><span>{labels[name]??name}{name==='priceLabel'&&kind!=='products'&&<Lock size={12} aria-label="Managed by Vigil"/>}</span><input aria-label={labels[name]??name} readOnly={name==='priceLabel'&&kind!=='products'} value={String(value)} onChange={e=>p.onField(name,e.target.value)}/>{name==='priceLabel'&&kind!=='products'&&<span className="hub-field-hint">Contact Vigil to update the price shown on your website.</span>}</label>)}
    {'tags' in current.data&&editable('tags')&&<label className="hub-field hub-field-wide">Categories<input value={current.data.tags.join(', ')} onChange={e=>p.onField('tags',e.target.value.split(',').map(v=>v.trim()).filter(Boolean))}/><span className="hub-field-hint">Separate categories with a comma.</span></label>}
    </div></Group>
    {'placeholder' in current.data&&current.data.placeholder&&<p className="hub-inline-note"><Info size={17}/>Vigil will confirm permission before this review can appear on your website.</p>}
    {(featurePolicy||kind==='products'&&!p.addingProduct)&&<Group icon={<Eye size={18}/>} title="Website visibility" caption="Choose where this entry appears.">
     {!featurePolicy?<label className="hub-feature-toggle"><span><Star size={17}/><span><strong>Featured product</strong><small>Show this in your website’s featured product sections.</small></span></span><input type="checkbox" aria-label="Featured product" checked={current.featured} onChange={e=>p.onFeature(e.target.checked)}/></label>:<label className="hub-field">Featured position<select value={slots.findIndex(row=>row?.id===current.id)+1||''} disabled={!canFeatureRecord(current,featurePolicy)&&!current.featured} onChange={e=>{const previous=slots.findIndex(row=>row?.id===current.id)+1;if(e.target.value)p.onSlot(Number(e.target.value),current.id);else if(previous)p.onSlot(previous,null);}}><option value="">Not featured</option>{slots.map((row,i)=><option key={i} value={i+1} disabled={!canFeatureRecord(current,featurePolicy)}>Position {i+1} of {featurePolicy.capacity}{row&&row.id!==current.id?` · ${row.data.title||'Untitled'}`:''}</option>)}</select><span className="hub-field-hint">{canFeatureRecord(current,featurePolicy)?'Choosing a filled position replaces its entry or swaps positions.':`Add ${featurePolicy.mediaType==='video'?'a video':'an image'} to choose a featured position.`}</span></label>}
    </Group>}
    {collection.hasDetailLinks&&!p.addingProduct&&<details className="hub-editor-advanced"><summary><Globe size={15}/>Website address</summary><label className="hub-field">Page address<input value={current.slug} maxLength={120} readOnly={p.slugLocked} onChange={e=>p.onSlug(e.target.value)}/>{p.slugLocked&&<span className="hub-field-hint">This address is in use on your website.</span>}</label></details>}
   </div>
   {hasMedia&&<aside className="hub-editor-aside"><Group icon={<ImageIcon size={18}/>} title={p.addingProduct?'Product photos':kind==='team'?'Profile photo':'Images & video'} caption={kind==='team'?'One portrait, or leave it blank.':'Your first image is the cover.'}>
    {selected?<><div className="hub-media-stage">{selected.type==='video'?<video controls preload="metadata" src={preview} poster={contentPreviewUrl(p.previews,selected.poster,selected.posterId)} aria-label={selected.alt||'Selected video'}/>:<img src={preview} alt={selected.alt||'Selected image'}/>}<span>{kind==='team'?'Profile photo':index===0?'Cover image':`Image ${index+1}`}</span></div>
    {media.length>1&&<div className="hub-media-thumbnails" role="group" aria-label="Entry images">{media.map((m,i)=><button type="button" key={m.id??i} aria-label={`Select ${m.type==='video'?'video':'image'} ${i+1}`} aria-pressed={index===i} onClick={()=>{setMediaIndex(i);setFrame(false);setPicker(null);}}>{contentPreviewUrl(p.previews,m.type==='video'?m.poster:m.src,m.type==='video'?m.posterId:m.id)?<img src={contentPreviewUrl(p.previews,m.type==='video'?m.poster:m.src,m.type==='video'?m.posterId:m.id)} alt=""/>:<ImageIcon size={18}/>}<span>{i+1}</span></button>)}</div>}
    </>:<div className="hub-media-empty"><ImageIcon size={28}/><strong>{kind==='team'?'Add a face to the name':'Bring this item to life'}</strong><p>{kind==='team'?'A portrait is optional.':'Add images from Files or upload a new one.'}</p></div>}
    <div className="hub-media-add"><button type="button" onClick={()=>{setFrame(false);setPicker('media');}}><FolderOpen size={16}/>Choose from Files</button><FileUploadButton className="hub-upload-button" ariaLabel={p.addingProduct?'Add product photo':kind==='team'?'Add team photo':'Add photos or video'} accept={p.addingProduct||kind==='team'?'image/jpeg,image/png,image/webp':'image/jpeg,image/png,image/webp,video/mp4,video/webm'} disabled={busy} onFiles={files=>void upload(files[0])}><UploadIcon size={16}/>{p.addingProduct?'Add photo':'Upload'}</FileUploadButton></div>
    <p className="hub-field-hint hub-media-limit">{kind==='team'?'JPG, PNG or WebP · up to 3 MB':`${media.length} of ${collection.maxMedia??30} files · photos up to 3 MB`}</p>
    {picker&&<ContentMediaPicker services={p.mediaServices?.library} website={p.website} collection={collection.id} imagesOnly={p.addingProduct||picker==='poster'||kind==='team'} onChoose={attachImage} onClose={()=>setPicker(null)} onBusy={p.onBusy}/>}
    {selected&&<div className="hub-media-details"><label className="hub-field">{kind==='team'?'Photo description':'Image or video description'}<input aria-label={kind==='team'?'Photo description':'Image or video description'} value={selected.alt} maxLength={240} onChange={e=>imageField('alt',e.target.value)}/><span className="hub-field-hint">Describe the image for people using screen readers.</span></label><label className="hub-field">{index===0&&['portfolio','gallery'].includes(kind)?'Post caption':'Caption'}<input aria-label="Caption" value={selected.caption} maxLength={400} onChange={e=>imageField('caption',e.target.value)}/><span className="hub-field-hint">Optional. Leave blank to hide it.</span></label>
     {selected.type==='video'&&<><div className="hub-media-video-actions"><button type="button" disabled={!preview} onClick={()=>{setPicker(null);setFrame(true);}}>Choose video frame</button><button type="button" onClick={()=>{setFrame(false);setPicker('poster');}}>Choose poster from Files</button><FileUploadButton className="hub-upload-button" ariaLabel={`Upload poster for video ${index+1}`} accept="image/jpeg,image/png,image/webp" disabled={busy} onFiles={files=>void upload(files[0],true)}>Upload poster</FileUploadButton></div>{frame&&preview&&<VideoPosterPicker key={`${current.id}-${selected.id??index}`} src={preview} onUse={file=>upload(file,true)} onBusy={p.onBusy} onClose={()=>setFrame(false)}/>}</>}
     <div className="hub-media-item-actions">{media.length>1&&<div role="group" aria-label="Image order"><button type="button" aria-label="Move image earlier" disabled={index===0} onClick={()=>moveImage(-1)}><ChevronLeft size={16}/></button><button type="button" aria-label="Move image later" disabled={index===media.length-1} onClick={()=>moveImage(1)}><ChevronRight size={16}/></button></div>}<button type="button" className="hub-remove-media" onClick={removeImage}><Trash2 size={14}/>Remove from entry</button></div>
    </div>}
   </Group></aside>}
  </fieldset></div>
  <footer className="hub-editor-footer">
    <div className="hub-editor-save-note">{p.isDraft?<Info size={16}/>:<Check size={16}/>}
      <span role="status">{p.message || (p.addingProduct && collection.deliveryPending ? 'Save a draft while your website catalog is being connected.'
        : p.addingProduct && p.changes > 1 ? 'Save this product as a draft. You can review and publish changes from the collection.'
        : p.isDraft ? `${p.changes} unpublished ${p.changes===1?'change':'changes'}. Your website is unchanged.` : 'Up to date with your website.')}</span>
      {p.error&&<p role="alert" className="hub-error">{p.error}</p>}
    </div>
    <div className="hub-actions">{canWrite?<>
      <button type="button" disabled={busy||!p.dirty} onClick={()=>p.onSave('draft')}><Save size={15}/>{pending?'Saving…':'Save draft'}</button>
      <button type="button" className="hub-primary" disabled={busy||!p.changes||collection.deliveryPending||p.addingProduct&&(p.changes!==1||!current.data.title.trim())} onClick={()=>p.onSave('publish')}>
        {p.addingProduct ? 'Publish product' : `Publish changes${p.changes?` (${p.changes})`:''}`}<ArrowUpRight size={15}/>
      </button>
    </>:<button type="button" onClick={p.onClose}>Done</button>}</div>
  </footer>
 </dialog>;
}
