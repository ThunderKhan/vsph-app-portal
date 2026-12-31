import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { FunnelSimpleIcon } from '@phosphor-icons/react/FunnelSimple'
import { MagnifyingGlassIcon } from '@phosphor-icons/react/MagnifyingGlass'
import { CalendarBlankIcon } from '@phosphor-icons/react/CalendarBlank'
import { BuildingsIcon } from '@phosphor-icons/react/Buildings'
import { ShieldCheckIcon } from '@phosphor-icons/react/ShieldCheck'
import { SquaresFourIcon } from '@phosphor-icons/react/SquaresFour'
import { CheckCircleIcon } from '@phosphor-icons/react/CheckCircle'
import { CheckIcon } from '@phosphor-icons/react/Check'
import { XIcon } from '@phosphor-icons/react/X'
import { CaretLeftIcon } from '@phosphor-icons/react/CaretLeft'
import type { ManagementSnapshot } from './admin-api'
import type { AdminRoute } from './portal-routes'

// The user-provided Filters and SmartFilterBuilder components define the
// searchable field/operator/value flow, segmented tokens and results toolbar.
// This adapter uses only the verified management snapshot; no demo data,
// requests, persistence, or authorization decisions are introduced.
export type FilterField = 'status'|'created'|'updated'|'role'|'organization'|'availableApp'
type Operator = 'is-any'|'is-not'|'before'|'after'
type FilterOption = { value:string; label:string }
type Facet = { key:FilterField;label:string;options:FilterOption[];date?:boolean }
type FilterRecord = {key:string; text:string; values:Partial<Record<FilterField,string[]>>}
export type AdminFilter = {field:FilterField;operator:Operator;values:string[]}
export type AdminFilterView = {query:string;filters:AdminFilter[];logic:'and'|'or'}
export type AdminFilterModel = {records:FilterRecord[];facets:Facet[];noun:string}
export const emptyFilterView = ():AdminFilterView=>({query:'',filters:[],logic:'and'})
const UNKNOWN='__not_recorded__', NONE='__none__'
const labelMap:Record<string,string>={active:'Active',disabled:'Disabled',pending:'Password change required',unconfigured:'Unconfigured',user:'User',admin:'Admin',superadmin:'Super admin'}
const fieldLabels:Record<FilterField,string>={status:'Status',created:'Created date',updated:'Updated date',role:'Role',organization:'Organization',availableApp:'Available app'}
const dateLabelFormat=new Intl.DateTimeFormat(undefined,{dateStyle:'medium'})
function dayKey(value:string|null):string {
  if(value===null)return UNKNOWN
  const d=new Date(value)
  return [String(d.getFullYear()).padStart(4,'0'),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
}
function dayLabel(value:string):string{
  if(value===UNKNOWN)return 'Not recorded'
  const [year,month,day]=value.split('-').map(Number)
  const date=new Date(0);date.setFullYear(year,month-1,day);date.setHours(0,0,0,0)
  return dateLabelFormat.format(date)
}
function normalize(value:string){return value.normalize('NFC').toLocaleLowerCase().trim()}
function facet(field:FilterField,options:FilterOption[],date=false):Facet {return {key:field,label:fieldLabels[field],options,date}}
function relationValues(values:string[]):string[]{return values.length?values:[NONE]}
const appFacetValue=(key:string)=>'app:'+key
function disambiguated<T extends {name:string;key:string}>(items:T[],getValue:(item:T)=>string):FilterOption[] {
  const counts=new Map<string,number>()
  for(const item of items)counts.set(item.name,(counts.get(item.name)??0)+1)
  return items.map(item=>({value:getValue(item),label:(counts.get(item.name)??0)>1?`${item.name} · ${item.key}`:item.name}))
}

export function buildAdminFilterModel(route:AdminRoute,snapshot:ManagementSnapshot|null):AdminFilterModel|null {
  if(!snapshot)return null
  let records:FilterRecord[],noun:string,extras:Facet[]=[]
  if(route==='/admin'){
    noun='organizations'
    records=snapshot.organizations.map(o=>({key:String(o.id),text:`${o.name} ${o.key}`,values:{status:[o.enabled?'active':'disabled'],created:[dayKey(o.created_at)],updated:[dayKey(o.updated_at)],availableApp:relationValues(snapshot.organization_apps.filter(a=>a.organization_id===o.id).map(a=>appFacetValue(a.app_key)))}}))
    extras=[facet('availableApp',[...disambiguated(snapshot.apps,a=>appFacetValue(a.key)),...(records.some(r=>r.values.availableApp?.includes(NONE))?[{value:NONE,label:'No available apps'}]:[])])]
  }else if(route==='/admin/applications'){
    noun='applications'
    records=snapshot.apps.map(a=>({key:a.key,text:`${a.name} ${a.description} ${a.key} ${a.launch_path??''}`,values:{status:[a.launch_path===null?'unconfigured':a.enabled?'active':'disabled'],created:[dayKey(a.created_at)],updated:[dayKey(a.updated_at)],organization:relationValues(snapshot.organization_apps.filter(link=>link.app_key===a.key).map(link=>String(link.organization_id)))}}))
    extras=[facet('organization',[...disambiguated(snapshot.organizations,o=>String(o.id)),...(records.some(r=>r.values.organization?.includes(NONE))?[{value:NONE,label:'No organization availability'}]:[])])]
  }else if(route==='/admin/users'){
    noun='users'
    records=snapshot.users.map(u=>({key:String(u.id),text:`${u.display_name??''} ${u.email}`,values:{status:[!u.active?'disabled':u.must_change_password?'pending':'active'],role:[u.role],created:[dayKey(u.created_at)],updated:[dayKey(u.updated_at)],organization:relationValues(snapshot.memberships.filter(m=>m.user_id===u.id).map(m=>String(m.organization_id)))}}))
    extras=[facet('role',['user','admin','superadmin'].filter(role=>records.some(r=>r.values.role?.includes(role))).map(value=>({value,label:labelMap[value]}))),facet('organization',[...disambiguated(snapshot.organizations,o=>String(o.id)),...(records.some(r=>r.values.organization?.includes(NONE))?[{value:NONE,label:'No organization'}]:[])])]
  }else return null
  const values=(field:FilterField)=>[...new Set(records.flatMap(r=>r.values[field]??[]))]
  const dates=(field:'created'|'updated')=>facet(field,values(field).sort((a,b)=>a===UNKNOWN?1:b===UNKNOWN?-1:b.localeCompare(a)).map(value=>({value,label:dayLabel(value)})),true)
  const status=facet('status',['active','disabled','pending','unconfigured'].filter(value=>values('status').includes(value)).map(value=>({value,label:labelMap[value]})))
  return {records,noun,facets:[status,...extras,dates('created'),dates('updated')].filter(f=>f.options.length>0)}
}
function matches(record:FilterRecord,filter:AdminFilter):boolean{
  const values=record.values[filter.field]??[]
  if(filter.operator==='before'||filter.operator==='after'){
    const threshold=filter.values[0]
    return Boolean(threshold&&threshold!==UNKNOWN&&values.some(value=>value!==UNKNOWN&&(filter.operator==='before'?value<threshold:value>threshold)))
  }
  const found=values.some(value=>filter.values.includes(value))
  return filter.operator==='is-not'?!found:found
}
export function matchingKeys(model:AdminFilterModel|null,view:AdminFilterView):string[]{
  if(!model)return []
  const query=normalize(view.query)
  return model.records.filter(record=>(!query||normalize(record.text).includes(query))&&(!view.filters.length||(view.logic==='and'?view.filters.every(filter=>matches(record,filter)):view.filters.some(filter=>matches(record,filter))))).map(record=>record.key)
}
function FieldGlyph({field}:{field:FilterField}){
  const Icon=field==='status'?CheckCircleIcon:field==='created'||field==='updated'?CalendarBlankIcon:field==='role'?ShieldCheckIcon:field==='organization'?BuildingsIcon:SquaresFourIcon
  return <Icon size={16} aria-hidden="true"/>
}
const operatorLabel=(operator:Operator,count:number)=>operator==='is-any'?(count===1?'is':'is any of'):operator==='is-not'?'is not':operator
type ModalState = {kind:'fields'}|{kind:'editor';draft:AdminFilter;editing:boolean;focus:'operator'|'value'}
export default function AdminFilterToolbar({model,view,change,resultCount}: {model:AdminFilterModel;view:AdminFilterView;change:(view:AdminFilterView)=>void;resultCount:number}){
  const [popover,setPopover]=useState<ModalState|null>(null),[find,setFind]=useState('')
  const root=useRef<HTMLDivElement>(null),filterButton=useRef<HTMLButtonElement>(null),panel=useRef<HTMLDivElement>(null),trigger=useRef<HTMLElement|null>(null)
  const panelId=useId()
  const fields=new Map(model.facets.map(f=>[f.key,f]))
  const close=(restore=true)=>{setPopover(null);setFind('');if(restore)requestAnimationFrame(()=>{const target=trigger.current; (target?.isConnected?target:filterButton.current)?.focus({preventScroll:true})})}
  useEffect(()=>{
    if(!popover)return
    function outside(event:PointerEvent){if(event.target instanceof Node&&!root.current?.contains(event.target)){setPopover(null);setFind('')}}
    document.addEventListener('pointerdown',outside)
    return ()=>document.removeEventListener('pointerdown',outside)
  },[Boolean(popover)])
  useEffect(()=>{
    if(!popover)return
    const target=popover.kind==='editor'&&popover.focus==='operator'?'button[data-operator-current=true]':'input[data-filter-search]'
    panel.current?.querySelector<HTMLElement>(target)?.focus({preventScroll:true})
  },[popover?.kind,popover?.kind==='editor'?popover.draft.field:null,popover?.kind==='editor'?popover.focus:null])
  function openFields(button:HTMLElement){
    if(popover?.kind==='fields'){close();return}
    trigger.current=button;setFind('');setPopover({kind:'fields'})
  }
  function openEditor(filter:AdminFilter,button:HTMLElement,focus:'operator'|'value'){
    trigger.current=button;setFind('');setPopover({kind:'editor',draft:{...filter,values:[...filter.values]},editing:true,focus})
  }
  function pickField(field:FilterField){setFind('');setPopover({kind:'editor',draft:{field,operator:'is-any',values:[]},editing:false,focus:'value'})}
  function patchDraft(patch:Partial<AdminFilter>){setPopover(previous=>previous?.kind==='editor'?{...previous,draft:{...previous.draft,...patch}}:previous)}
  function setOperator(operator:Operator){
    if(popover?.kind!=='editor')return
    const values=operator==='before'||operator==='after'?popover.draft.values.filter(v=>v!==UNKNOWN).slice(0,1):popover.draft.values
    patchDraft({operator,values})
  }
  function toggleValue(value:string){
    if(popover?.kind!=='editor')return
    const draft=popover.draft,range=draft.operator==='before'||draft.operator==='after'
    patchDraft({values:draft.values.includes(value)?draft.values.filter(v=>v!==value):range?[value]:[...draft.values,value]})
  }
  function apply(){
    if(popover?.kind!=='editor'||!popover.draft.values.length)return
    const next=popover.draft
    change({...view,filters:view.filters.some(f=>f.field===next.field)?view.filters.map(f=>f.field===next.field?next:f):[...view.filters,next]});close()
  }
  function remove(field:FilterField){change({...view,filters:view.filters.filter(f=>f.field!==field),logic:view.filters.length<=2?'and':view.logic});setPopover(null);setFind('');requestAnimationFrame(()=>filterButton.current?.focus({preventScroll:true}))}
  function clear(){change(emptyFilterView());setPopover(null);setFind('');requestAnimationFrame(()=>filterButton.current?.focus({preventScroll:true}))}
  function panelKeys(event:KeyboardEvent<HTMLDivElement>){
    if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close();return}
    if(!['ArrowDown','ArrowUp','Home','End'].includes(event.key))return
    const target=event.target
    if(!(target instanceof HTMLElement)||(!target.matches('input[data-filter-search]')&&!target.matches('[data-filter-option]')))return
    if(target.matches('input')&&(event.key==='Home'||event.key==='End'))return
    const options=Array.from(panel.current?.querySelectorAll<HTMLButtonElement>('button[data-filter-option]:not([disabled])')??[])
    if(!options.length)return
    const index=options.indexOf(target as HTMLButtonElement)
    const next=event.key==='Home'?0:event.key==='End'?options.length-1:event.key==='ArrowDown'?(index+1+options.length)%options.length:index<0?options.length-1:(index-1+options.length)%options.length
    event.preventDefault();options[next]?.focus()
  }
  const active=popover?.kind==='editor'?fields.get(popover.draft.field):null
  const scoped=view.filters.length>0||normalize(view.query)!==''
  const countLabel=scoped?`${resultCount} of ${model.records.length}`:String(model.records.length)
  const availableFields=model.facets.filter(f=>normalize(f.label).includes(normalize(find)))
  return <div className="admin-filter-toolbar" ref={root} onBlurCapture={event=>{if(popover&&event.relatedTarget instanceof Node&&!root.current?.contains(event.relatedTarget))close(false)}}>
    <div className="admin-toolbar-top">
      <div className="admin-toolbar-search"><MagnifyingGlassIcon size={17} aria-hidden="true"/><input type="search" autoComplete="off" spellCheck={false} aria-label={`Search ${model.noun}`} placeholder={`Search ${model.noun}…`} value={view.query} onChange={event=>change({...view,query:event.target.value})}/>{view.query&&<button type="button" className="admin-search-clear" aria-label="Clear table search" onClick={()=>{change({...view,query:''});root.current?.querySelector<HTMLInputElement>('input[type=search]')?.focus()}}><XIcon size={16} aria-hidden="true"/></button>}</div>
      <button ref={filterButton} className="admin-filter-button" type="button" aria-haspopup="dialog" aria-controls={popover?panelId:undefined} aria-expanded={Boolean(popover)} onClick={event=>openFields(event.currentTarget)}><FunnelSimpleIcon size={17} aria-hidden="true"/>Filter</button>
      <span className="admin-filter-count" role="status" aria-live="polite">{countLabel} {model.records.length===1?model.noun.slice(0,-1):model.noun}</span>
    </div>
    {view.filters.length>0&&<div className="admin-filter-tokens" role="group" aria-label="Active filters">
      {view.filters.length>1&&<button type="button" className="admin-filter-logic" aria-label={`Match ${view.logic==='and'?'all':'any'} filters; switch to ${view.logic==='and'?'OR':'AND'}`} onClick={()=>change({...view,logic:view.logic==='and'?'or':'and'})}>{view.logic==='and'?'AND':'OR'}</button>}
      {view.filters.map(filter=>{
        const field=fields.get(filter.field)
        if(!field)return null
        const names=filter.values.map(v=>field.options.find(option=>option.value===v)?.label??'Unavailable value')
        return <div key={filter.field} className="admin-filter-token">
          <button type="button" className="admin-token-field" aria-haspopup="dialog" aria-expanded={popover?.kind==='editor'&&popover.draft.field===filter.field} aria-label={`Edit ${field.label} filter`} onClick={e=>openEditor(filter,e.currentTarget,'value')}><FieldGlyph field={field.key}/>{field.label}</button>
          <button type="button" className="admin-token-operator" aria-haspopup="dialog" aria-expanded={popover?.kind==='editor'&&popover.draft.field===filter.field} aria-label={`Change ${field.label} operator`} onClick={e=>openEditor(filter,e.currentTarget,'operator')}>{operatorLabel(filter.operator,filter.values.length)}</button>
          <button type="button" className="admin-token-value" aria-haspopup="dialog" aria-expanded={popover?.kind==='editor'&&popover.draft.field===filter.field} title={names.join(', ')} aria-label={`Change ${field.label} value: ${names.join(', ')}`} onClick={e=>openEditor(filter,e.currentTarget,'value')}>{names.length>2?`${names.length} selected`:names.join(', ')}</button>
          <button type="button" className="admin-token-remove" aria-label={`Remove ${field.label} filter`} onClick={()=>remove(filter.field)}><XIcon size={14} aria-hidden="true"/></button>
        </div>
      })}
      <button type="button" className="admin-filter-clear" onClick={clear}>Clear all</button>
    </div>}
    {popover&&<div className="admin-filter-popover" role="dialog" aria-label={popover.kind==='fields'?'Add filter':`Edit ${active?.label??'filter'}`} id={panelId} ref={panel} onKeyDown={panelKeys}>
      {popover.kind==='fields'?<>
        <div className="admin-filter-panel-head"><strong>Filter by</strong><button type="button" className="admin-filter-icon" aria-label="Close filter" onClick={()=>close()}><XIcon size={16} aria-hidden="true"/></button></div>
        <div className="admin-filter-find"><MagnifyingGlassIcon size={15} aria-hidden="true"/><input data-filter-search autoComplete="off" spellCheck={false} value={find} onChange={e=>setFind(e.target.value)} aria-label="Search filter fields" placeholder="Find a field…"/></div>
        <div className="admin-filter-options">{availableFields.length?availableFields.map(field=><button type="button" key={field.key} className="admin-filter-option" data-filter-option disabled={view.filters.some(f=>f.field===field.key)} onClick={()=>pickField(field.key)}><FieldGlyph field={field.key}/><span>{field.label}</span>{view.filters.some(f=>f.field===field.key)&&<CheckIcon size={15} aria-hidden="true"/>}</button>):<p>No matching fields.</p>}</div>
      </>:active&&<>
        <div className="admin-filter-panel-head">{!popover.editing&&<button type="button" className="admin-filter-icon" aria-label="Back to filter fields" onClick={()=>{setFind('');setPopover({kind:'fields'})}}><CaretLeftIcon size={16} aria-hidden="true"/></button>}<strong>{active.label}</strong><button type="button" className="admin-filter-icon" aria-label="Close filter" onClick={()=>close()}><XIcon size={16} aria-hidden="true"/></button></div>
        <div className="admin-filter-operators" role="group" aria-label="Filter operator">{(['is-any','is-not',...(active.date?['before','after']:[])] as Operator[]).map(operator=><button type="button" key={operator} aria-pressed={popover.draft.operator===operator} data-operator-current={popover.draft.operator===operator} onClick={()=>setOperator(operator)}>{operatorLabel(operator,2)}</button>)}</div>
        <div className="admin-filter-find"><MagnifyingGlassIcon size={15} aria-hidden="true"/><input data-filter-search autoComplete="off" spellCheck={false} aria-label={`Search ${active.label.toLowerCase()} values`} placeholder="Find a value…" value={find} onChange={e=>setFind(e.target.value)}/></div>
        <div className="admin-filter-options">{active.options.filter(option=>normalize(option.label).includes(normalize(find))&&(!['before','after'].includes(popover.draft.operator)||option.value!==UNKNOWN)).map(option=><button type="button" key={option.value} className="admin-filter-option" data-filter-option aria-pressed={popover.draft.values.includes(option.value)} onClick={()=>toggleValue(option.value)}><span>{option.label}</span><span className="admin-filter-check" data-checked={popover.draft.values.includes(option.value)}><CheckIcon size={14} aria-hidden="true"/></span></button>)}
          {!active.options.some(option=>normalize(option.label).includes(normalize(find))&&(!['before','after'].includes(popover.draft.operator)||option.value!==UNKNOWN))&&<p>No matching values.</p>}</div>
        {['before','after'].includes(popover.draft.operator)&&<p className="admin-help admin-filter-date-note">Compares calendar dates; unknown dates are excluded.</p>}
        <div className="admin-filter-panel-foot"><span>{popover.draft.values.length} selected</span><button type="button" className="admin-primary" disabled={!popover.draft.values.length} onClick={apply}>Apply</button></div>
      </>}
    </div>}
  </div>
}
