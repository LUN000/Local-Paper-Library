const $ = (s)=>document.querySelector(s);
const state={papers:[],active:null,objectUrls:new Map(),dirHandle:null,mode:'preview',tab:'pdf',collapsed:new Set(),source:'files',assets:new Map(),rootName:'Research'};
const normalize=(name)=>name.replace(/\.[^.]+$/,'').trim().toLowerCase().replace(/[\s_-]+/g,' ');
const ext=(name)=>name.split('.').pop().toLowerCase();
const isPdf=(f)=>ext(f.name)==='pdf';
const noteExts=['txt','md','markdown','docx'];
const isNote=(f)=>noteExts.includes(ext(f.name));
const categoryOf=(f)=>{const path=(f.relativePath||f.webkitRelativePath||f.name).replace(/\\/g,'/');const parts=path.split('/').filter(Boolean);/* relativePath from the Research API and folder picker is already relative to Research; only remove an explicit Research root. */if(parts[0]?.toLowerCase()==='research')parts.shift();parts.pop();return parts.join(' / ')||'未分類';};
function cleanupUrls(){for(const url of state.objectUrls.values())URL.revokeObjectURL(url);state.objectUrls.clear()}
function addFiles(files,source='files',rootName='Research'){cleanupUrls();state.source=source;state.rootName=rootName;state.assets.clear();const arr=[...files];for(const f of arr)state.assets.set(filePath(f),f); const byFolder=new Map();for(const f of arr){if(!isPdf(f)&&!isNote(f))continue;const category=categoryOf(f);if(!byFolder.has(category))byFolder.set(category,[]);byFolder.get(category).push(f)}const papers=[];for(const [category,items] of byFolder){const pdfs=items.filter(isPdf),notes=items.filter(isNote);for(const pdf of pdfs)papers.push({pdf,note:notes.find(n=>normalize(n.name)===normalize(pdf.name))||null,category});if(!pdfs.length)for(const note of notes)papers.push({pdf:null,note,category})}state.papers=papers;state.active=null;renderList();if(state.papers.length)selectPaper(state.papers[0]);else showWelcome()}
async function readFolder(handle){const files=[];async function walk(h,prefix=''){for await(const entry of h.values()){if(entry.kind==='file'){const f=await entry.getFile();Object.defineProperty(f,'relativePath',{value:prefix+f.name});files.push(f)}else if(entry.kind==='directory')await walk(entry,prefix+entry.name+'/')}}await walk(handle);addFiles(files,'folder',handle.name)}
async function pickFolder(){if(!window.showDirectoryPicker){alert('此瀏覽器不支援資料夾讀取 API，請使用「選擇 PDF / 筆記檔」方式。建議使用 Chrome 或 Edge。');return}try{const handle=await window.showDirectoryPicker({mode:'read'});state.dirHandle=handle;await readFolder(handle)}catch(e){if(e.name!=='AbortError')alert('無法讀取資料夾：'+e.message)}}
async function loadDefaultResearch(){try{const response=await fetch('/api/research-files');if(!response.ok)throw new Error('No local server');const paths=await response.json();const files=[];for(const path of paths){const res=await fetch('/'+path.split('/').map(encodeURIComponent).join('/'));if(!res.ok)continue;const blob=await res.blob();const name=path.split('/').pop();const f=new File([blob],name,{type:blob.type||'application/octet-stream'});Object.defineProperty(f,'relativePath',{value:path.replace(/^Research\//i,'')});files.push(f)}addFiles(files,'server');if(!files.length)showWelcome()}catch(_){showWelcome()}}
function renderList(){const q=$('#search').value.trim().toLowerCase();const list=$('#paperList');list.innerHTML='';const visible=state.papers.filter(p=>(p.pdf?.name||p.note?.name||'').toLowerCase().includes(q)||p.category.toLowerCase().includes(q));$('#paperCount').textContent=state.papers.length;if(!visible.length){list.innerHTML='<div class="empty-library">沒有符合的檔案</div>';return}const groups=new Map();for(const p of visible){if(!groups.has(p.category))groups.set(p.category,[]);groups.get(p.category).push(p)}for(const [category,papers] of [...groups].sort((a,b)=>a[0].localeCompare(b[0],'zh-Hant'))){const group=document.createElement('section');group.className='category-group';const heading=document.createElement('button');heading.className='category-heading';heading.type='button';heading.innerHTML=`<span class="category-chevron">${state.collapsed.has(category)?'▸':'▾'}</span><span class="category-folder">▰</span><span class="category-name"></span><span class="category-count">${papers.length}</span>`;heading.querySelector('.category-name').textContent=category;heading.onclick=()=>{state.collapsed.has(category)?state.collapsed.delete(category):state.collapsed.add(category);renderList()};group.append(heading);if(!state.collapsed.has(category)){for(const p of papers){const name=p.pdf?.name||p.note?.name||'Untitled';const item=document.createElement('div');item.className='paper-item'+(state.active===p?' active':'');item.innerHTML=`<span class="file-icon">${p.pdf?'PDF':'NOTE'}</span><div><div class="paper-name"></div><div class="paper-sub">${p.note?'有附筆記':'尚無筆記'}</div></div>`;item.querySelector('.paper-name').textContent=name;item.onclick=()=>selectPaper(p);group.append(item)}}list.append(group)}}
function showWelcome(){$('#welcome').classList.remove('hidden');$('#workspace').classList.add('hidden');$('#currentCrumb').textContent='Overview'}
async function loadNote(p){if(!p.note)return '';return await p.note.text()}
async function renderDocx(file){const host=$('#docxNotes');host.innerHTML='';host.classList.remove('hidden');if(window.docx&&window.docx.renderAsync&&window.JSZip&&typeof window.JSZip.loadAsync==='function'){await window.docx.renderAsync(await file.arrayBuffer(),host,null,{className:'docx-render',inWrapper:true,ignoreWidth:false,ignoreHeight:false,ignoreFonts:false,breakPages:true,ignoreLastRenderedPageBreak:false,experimental:false,useBase64URL:true,renderChanges:false,renderHeaders:true,renderFooters:true,renderFootnotes:true,renderEndnotes:true});return true}if(window.mammoth){const result=await mammoth.convertToHtml({arrayBuffer:await file.arrayBuffer()});host.innerHTML=window.DOMPurify?DOMPurify.sanitize(result.value):result.value;return true}throw new Error('DOCX 預覽元件或 JSZip 未載入。請確認網路連線，重新整理頁面；若仍失敗，請檢查 jszip.min.js 與 docx-preview.min.js 是否成功載入。')}
async function selectPaper(p){const previousTab=state.active?state.tab:'pdf';state.active=p;renderList();$('#welcome').classList.add('hidden');$('#workspace').classList.remove('hidden');const title=p.pdf?.name||p.note?.name||'Untitled';$('#currentCrumb').textContent=(p.category==='未分類'?'':p.category+' / ')+title;if(p.pdf){let url=state.objectUrls.get(p.pdf);if(!url){url=URL.createObjectURL(p.pdf);state.objectUrls.set(p.pdf,url)}$('#pdfFrame').src=url;$('#openOriginal').disabled=false;$('#openOriginal').onclick=()=>window.open(url,'_blank')}else{$('#pdfFrame').removeAttribute('src');$('#openOriginal').disabled=true}$('#noteIndicator').textContent=p.note?'●':'';const type=p.note?ext(p.note.name):'';const isDocx=type==='docx';$('#notesType').textContent=p.note?type.toUpperCase()+' NOTE':'NEW NOTE';$('#notesEditor').value='';$('#notesPreview').innerHTML='';$('#docxNotes').innerHTML='';$('#docxNotes').classList.add('hidden');$('#notesEditor').classList.remove('hidden');$('#notesPreview').classList.add('hidden');$('.note-modebar').classList.toggle('hidden',isDocx);$('.notes-hint').textContent=isDocx?'Word 原始版面預覽：保留段落、標題、表格、圖片與分頁。若要編輯，請將內容另存為 Markdown。':'支援 Markdown、LaTeX、程式碼區塊與即時預覽。修改內容可下載為 .md，不會覆寫原始筆記。';$('#downloadNote').textContent=isDocx?'下載原始 DOCX':'下載 Markdown';$('#downloadNote').onclick=isDocx?()=>downloadOriginal(p.note):downloadNote;if(isDocx){$('#notesEditor').classList.add('hidden');$('#notesPanel').classList.add('docx-mode');try{await renderDocx(p.note)}catch(err){$('#docxNotes').textContent='Word 檔案渲染失敗：'+err.message;$('#docxNotes').classList.remove('hidden')}}else{$('#notesPanel').classList.remove('docx-mode');if(p.note){try{$('#notesEditor').value=await loadNote(p)}catch(err){$('#notesEditor').value='筆記讀取失敗：'+err.message}}setNoteMode('preview')}setTab(p.pdf?previousTab:'notes')}
function downloadOriginal(file){const url=URL.createObjectURL(file);const a=document.createElement('a');a.href=url;a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
// Image references are relative to the note, not index.html.
const filePath=f=>(f.relativePath||f.webkitRelativePath||f.name).replace(/\\/g,'/');
const encodePath=path=>path.split('/').map(encodeURIComponent).join('/');
function resolveImagePath(raw,notePath,rootName='Research'){
  const src=raw.trim().replace(/\\/g,'/');
  if(!src||/^[a-z][a-z0-9+.-]*:/i.test(src)||src.startsWith('//'))return null;
  const base=new URL(encodePath(notePath),'https://paper-library.invalid/');
  const rootPrefix='/'+encodeURIComponent(rootName)+'/';
  const relative=src.toLowerCase().startsWith(rootPrefix.toLowerCase())?src.slice(rootPrefix.length-1):src;
  const url=new URL(relative,base);
  if(url.origin!==base.origin)return null;
  const path=url.pathname.slice(1).split('/').map(decodeURIComponent);
  if(path.some(part=>part==='..'||part==='.'||part.includes('/')||part.includes('\\')||part.includes('\0')))return null;
  return {path:path.join('/'),hash:url.hash};
}
function rewriteMarkdownImages(host){
  const note=state.active?.note||state.active?.pdf;
  if(!note)return;
  for(const img of host.querySelectorAll('img')){
    const raw=img.getAttribute('src')||'';
    if(/^(https?:|data:image\/|\/\/)/i.test(raw))continue;
    img.removeAttribute('srcset');
    const report=()=>{img.classList.add('image-unavailable');img.title='圖片無法載入：'+raw+'（請確認圖片存在且路徑相對於筆記）';const hint=document.createElement('span');hint.className='image-error';hint.textContent='圖片無法載入：'+raw;img.replaceWith(hint)};
    let target;try{target=resolveImagePath(raw,filePath(note),state.rootName)}catch(_){report();continue}
    if(!target||!target.path){report();continue}
    img.addEventListener('error',report,{once:true});
    if(state.source==='server'){
      img.src='/Research/'+encodePath(target.path)+target.hash;
    }else{
      const file=state.assets.get(target.path);
      if(!file){report();continue}
      let url=state.objectUrls.get(file);
      if(!url){url=URL.createObjectURL(file);state.objectUrls.set(file,url)}
      img.src=url+target.hash;
    }
  }
}
function renderMarkdown(){const raw=$('#notesEditor').value;let html='';if(window.marked)html=marked.parse(raw);else html='<pre>'+raw.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]))+'</pre>';if(window.DOMPurify)html=DOMPurify.sanitize(html);const template=document.createElement('template');template.innerHTML=html;rewriteMarkdownImages(template.content);$('#notesPreview').replaceChildren(template.content);if(window.renderMathInElement)renderMathInElement($('#notesPreview'),{delimiters:[{left:'$$',right:'$$',display:true},{left:'\\[',right:'\\]',display:true},{left:'$',right:'$',display:false},{left:'\\(',right:'\\)',display:false}],throwOnError:false})}
function setNoteMode(mode){state.mode=mode;const preview=mode==='preview';$('#notesEditor').classList.toggle('hidden',preview);$('#notesPreview').classList.toggle('hidden',!preview);$('#editMode').classList.toggle('active',!preview);$('#previewMode').classList.toggle('active',preview);if(preview){renderMarkdown();$('#notesPreview').scrollTop=0}}
function setTab(tab){state.tab=tab;const split=tab==='split';document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('active',t.dataset.tab===tab));$('#pdfPanel').classList.toggle('hidden',tab==='notes');$('#notesPanel').classList.toggle('hidden',tab==='pdf');$('.content-panels').classList.toggle('split-view',split);$('#splitControl').classList.toggle('hidden',!split)}
$('#toggleSidebar').onclick=()=>{const collapsed=$('.app-shell').classList.toggle('sidebar-collapsed');$('#toggleSidebar').setAttribute('aria-expanded',String(!collapsed));$('#toggleSidebar').textContent=collapsed?'☰ 展開目錄':'☰ 收合目錄'};
$('#splitRatio').oninput=e=>{const value=Number(e.target.value);$('.content-panels').style.setProperty('--pdf-share',value+'%');$('#ratioLabel').textContent=value+' / '+(100-value)};

function downloadNote(){const p=state.active;if(!p)return;const title=(p.pdf?.name||p.note?.name||'notes').replace(/\.(pdf|txt|md|markdown|docx)$/i,'');const content=$('#notesEditor').value;const blob=new Blob([content],{type:'text/markdown;charset=utf-8'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=title+'-notes.md';a.click();URL.revokeObjectURL(a.href)}
$('#openFolder').onclick=pickFolder;$('#welcomeOpen').onclick=pickFolder;$('#chooseFiles').onclick=()=>$('#fileInput').click();$('#fileInput').onchange=e=>addFiles(e.target.files);$('#search').oninput=renderList;$('#downloadNote').onclick=downloadNote;$('#editMode').onclick=()=>setNoteMode('edit');$('#previewMode').onclick=()=>setNoteMode('preview');$('#notesEditor').addEventListener('input',()=>{if(state.mode==='preview')renderMarkdown()});document.querySelectorAll('.tab').forEach(t=>t.onclick=()=>setTab(t.dataset.tab));
loadDefaultResearch();
