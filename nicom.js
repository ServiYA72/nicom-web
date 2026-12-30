/* Nicom System · lógica compartida de la tienda: catálogo, carrito, pedido por WhatsApp. Cada página usa solo lo que tiene. */
/* ===== CONFIGURACIÓN (único lugar para cambiar datos) ===== */
var CFG={
  url:'https://tkhzuopapvclmcgxyood.supabase.co',
  key:'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRraHp1b3BhcHZjbG1jZ3h5b29kIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODgyMDAzNTIsImV4cCI6MjEwMzc3NjM1Mn0.26o1jnPJzcokhweNiMpOB5A3rsUE3ZjxVV9YucD9ByU',
  slug:'nicom',
  tid:'d0b12d88-fb26-4b50-b477-aabdac9cc1f5',
  wa:'584242342204',
  pagina:24
};
var CHIPS=['Cámaras y CCTV','Control de acceso','UPS y energía','Redes','Laptops','Desktops','Monitores','Impresoras','Componentes de PC','Almacenamiento y memoria','Teléfonos y tablets','Audio y sonido','Accesorios','Muebles y oficina','Climatización','Televisores','Domótica','Proyectores','Baterías y energía portátil','Gaming y consolas','Software y licencias'];
var CONTEO=['Cámaras y CCTV','Control de acceso','UPS y energía','Redes','Software y licencias','Laptops','Impresoras'];
var LIST='id,nombre,sku,categoria,imagen_url,stock,precio_efectivo_usd,precio_bs,bajo_de_precio,precio_anterior_usd';

var $=function(s){return document.querySelector(s)};
var $$=function(s){return Array.prototype.slice.call(document.querySelectorAll(s))};
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function okUrl(u){return typeof u==='string'&&/^https:\/\//i.test(u)?u:''}
function usd(n){return '$'+Number(n).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})}
function bs(n){return 'Bs. '+Number(n).toLocaleString('es-VE',{minimumFractionDigits:2,maximumFractionDigits:2})}
function waUrl(t){return 'https://wa.me/'+CFG.wa+'?text='+encodeURIComponent(t)}
function toast(t,conVer){var e=$('#toast');if(!e)return;if(conVer){e.innerHTML='<span>'+esc(t)+'</span><button type="button" class="toast-act" data-ver-pedido>Ver pedido →</button>'}else{e.textContent=t}e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(function(){e.classList.remove('on')},conVer?3400:2200)}
/* Nombre legible: quita códigos [entre corchetes] y pasa MAYÚSCULAS a minúsculas, sin tocar la base de datos */
var MIN={de:1,del:1,con:1,para:1,y:1,en:1,la:1,el:1,los:1,las:1,por:1,a:1,o:1,un:1,una:1};
/* Características: la base ya entrega solo las públicas ({marca, caracteristicas}) y la descripción solo de la IA.
   Aquí únicamente se ordenan para que se lean como ficha técnica. */
var ORDEN_ESPEC=['marca','modelo','procesador','memoria ram','almacenamiento','capacidad de almacenamiento','capacidad','tipo','factor de forma','interfaz','buffer','pantalla','tamaño de pantalla','resolución','tasa de refresco','sistema operativo','voltaje','protección','tomas de corriente','color','teclado','accesorios incluidos'];
function paresEspec(e){
  var c=e&&typeof e==='object'?e.caracteristicas:null;if(!c||typeof c!=='object')return[];
  var p=Object.keys(c).map(function(k){return[k,String(c[k]==null?'':c[k]).trim()]}).filter(function(x){return x[0]&&x[1]});
  p.sort(function(a,b){var i=ORDEN_ESPEC.indexOf(a[0].toLowerCase()),j=ORDEN_ESPEC.indexOf(b[0].toLowerCase());i=i<0?99:i;j=j<0?99:j;return i-j||a[0].localeCompare(b[0],'es')});
  return p.slice(0,14)}
function limpio(n){
  n=String(n==null?'':n).replace(/\s*\[[^\]]*\]\s*/g,' ').replace(/\s+/g,' ').trim();
  /* Quita marcas duplicadas al inicio o seguidas (ej. "Asus Asus" -> "Asus", "Epson Epson" -> "Epson") */
  n=n.replace(/\b([A-Za-z0-9]{2,})\s+\1\b/gi,'$1');
  var L=n.replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ]/g,'');
  if(!L||L.replace(/[^A-ZÁÉÍÓÚÑ]/g,'').length/L.length<0.7)return n;
  return n.split(' ').map(function(w,i){
    var b=w.toLowerCase();
    if(i>0&&MIN[b])return b;
    if(/\d/.test(w)||(w.length<=3&&w===w.toUpperCase()))return w;
    return w.charAt(0)+w.slice(1).toLowerCase();
  }).join(' ');
}
/* Producto sin foto: ficha técnica limpia con ícono de categoría, marca y SKU */
var PH='<img class="phl" src="img/logo-nicom.png" alt="">';
var MARCAS=['Hikvision','HiLook','Dahua','EZVIZ','Imou','TP-Link','Mercusys','Ubiquiti','MikroTik','Tenda','Cisco','D-Link','Epson','Canon','Lenovo','Asus','Dell','Acer','MSI','Samsung','LG','Xiaomi','Redmi','Apple','Microsoft','Kaspersky','ESET','APC','Forza','Tripp Lite','Vertiv','CDP','ZKTeco','Kingston','Crucial','Western Digital','WD','Seagate','SanDisk','Logitech','Genius','Havit','Argom','KlipXtreme','Unno','ASRock','Gigabyte','Corsair','Intel','AMD','SAT','Spidertec','Jemip','Zebra','Honeywell','Razer','Redragon','JBL','Sony','HP'];
function marcaDe(p){
  var n=String(p&&p.nombre||'');
  for(var i=0;i<MARCAS.length;i++){
    var m=MARCAS[i],re=new RegExp('(?:^|[^A-Za-z0-9])'+m.replace(/[-\/\\^$*+?.()|[\]{}]/g,'\\$&')+'(?:$|[^A-Za-z0-9])','i');
    if(re.test(n))return m==='WD'?'Western Digital':m;
  }
  return '';
}
function normTxt(s){return String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')}
function svgCat(cat){
  var c=normTxt(cat);
  if(/camara|cctv|seguridad/.test(c))return '<svg viewBox="0 0 24 24"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>';
  if(/acceso|biometr/.test(c))return '<svg viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/></svg>';
  if(/ups|energ|bater|regulador|volt/.test(c))return '<svg viewBox="0 0 24 24"><path d="M13 2L3 14h7l-1 8 10-12h-7l1-8z"/></svg>';
  if(/red|router|switch|wifi|access/.test(c))return '<svg viewBox="0 0 24 24"><path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><circle cx="12" cy="20" r="1"/></svg>';
  if(/laptop|notebook/.test(c))return '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M2 20h20"/></svg>';
  if(/desktop|computad|servidor|pc/.test(c))return '<svg viewBox="0 0 24 24"><rect x="4" y="2" width="16" height="20" rx="2"/><path d="M8 6h8M8 10h8M12 18h.01"/></svg>';
  if(/monitor|televis|pantalla/.test(c))return '<svg viewBox="0 0 24 24"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/></svg>';
  if(/impres|tinta|toner|cartucho|plotter/.test(c))return '<svg viewBox="0 0 24 24"><path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>';
  if(/componente|procesador|madre|video|case|fuente|cooler/.test(c))return '<svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="1"/><path d="M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 15h3M1 9h3M1 15h3"/></svg>';
  if(/almacen|disco|memor|ssd|pen/.test(c))return '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 14h18M7 17h.01M11 17h.01"/></svg>';
  if(/telefon|tablet/.test(c))return '<svg viewBox="0 0 24 24"><rect x="5" y="2" width="14" height="20" rx="2"/><path d="M12 18h.01"/></svg>';
  if(/audio|sonido|audif|corneta/.test(c))return '<svg viewBox="0 0 24 24"><path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1v-6h3v4zM3 19a2 2 0 0 0 2 2h1v-6H3v4z"/></svg>';
  if(/domotic/.test(c))return '<svg viewBox="0 0 24 24"><path d="M3 10l9-7 9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/></svg>';
  if(/proyector/.test(c))return '<svg viewBox="0 0 24 24"><rect x="2" y="8" width="20" height="8" rx="2"/><circle cx="15" cy="12" r="2.5"/><path d="M6 12h4M6 18v2M18 18v2"/></svg>';
  if(/gaming|consola/.test(c))return '<svg viewBox="0 0 24 24"><rect x="2" y="7" width="20" height="10" rx="4"/><path d="M6 12h4M8 10v4M15 11h.01M18 13h.01"/></svg>';
  if(/software|licencia/.test(c))return '<svg viewBox="0 0 24 24"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5M2 12l10 5 10-5"/></svg>';
  return '<svg viewBox="0 0 24 24"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><path d="M3.27 6.96L12 12.01l8.73-5.05M12 22.08V12"/></svg>';
}
function fichaPh(p){
  var m=marcaDe(p),sku=p&&p.sku?String(p.sku).trim():'';
  return '<div class="ficha-ph"><div class="ficha-ico">'+svgCat(p&&p.categoria)+'</div>'
    +(m?'<span class="ficha-marca">'+esc(m)+'</span>':'')
    +(sku?'<span class="ficha-sku">Ref: '+esc(sku.slice(0,22))+'</span>':'')
    +'</div>';
}
function pctBajo(p){
  var ant=Number(p&&p.precio_anterior_usd||0),act=Number(p&&p.precio_efectivo_usd||0);
  if(!(p&&p.bajo_de_precio&&ant>act&&act>0))return 0;
  return Math.round((1-act/ant)*100);
}
function onImgErr(el,id){
  var p=P[id];
  if(el&&el.parentNode)el.outerHTML=p?fichaPh(p):PH;
}
function copiarTexto(txt){
  if(navigator.clipboard&&navigator.clipboard.writeText){
    navigator.clipboard.writeText(txt).then(function(){toast('Enlace copiado para compartir')}).catch(function(){copiarFallback(txt)});
  }else copiarFallback(txt);
}
function copiarFallback(txt){
  try{var ta=document.createElement('textarea');ta.value=txt;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();document.execCommand('copy');ta.remove();toast('Enlace copiado para compartir')}
  catch(_){toast('No se pudo copiar el enlace')}
}

/* ===== WhatsApp en todos los botones con data-wa ===== */
var VEND={codigo:null,nombre:''};
function aplicarWaBotones(){$$('[data-wa]').forEach(function(a){a.href=waUrl(a.getAttribute('data-wa'));a.target='_blank'})}
aplicarWaBotones();

/* ===== Menú móvil ===== */
$('#burger').onclick=function(){var m=$('#mmenu'),o=m.classList.toggle('open');this.setAttribute('aria-expanded',o)};
$$('#mmenu a').forEach(function(a){a.addEventListener('click',function(){$('#mmenu').classList.remove('open')})});

/* ===== Acceso a datos (solo lectura de vistas públicas) ===== */
function api(path,extra){
  var h={apikey:CFG.key,Authorization:'Bearer '+CFG.key};
  if(extra)for(var k in extra)h[k]=extra[k];
  return fetch(CFG.url+'/rest/v1/'+path,{headers:h});
}
/* ===== Precio claro: se muestra el "$ ref" (referencia) que se paga en Bs. a tasa BCV; con divisas/efectivo hay descuento ===== */
var T={bcv:0,bin:0,fecha:'',fail:false};
var DESC_DIVISAS=false; /* DESC_DIVISAS=false: NO mostrar al cliente el descuento por pagar en divisas (apagado hasta validar con abogado/contador). Poner true para encenderlo. */
function refDe(n){return T.bcv&&T.bin?Math.ceil(Number(n)*T.bin/T.bcv*100-1e-9)/100:0}   /* $ ref (centavo hacia arriba) */
function bsRef(r){return T.bcv?Math.round(r*T.bcv*100)/100:0}                              /* Bs. a pagar = $ ref x tasa BCV (cuadra exacto) */
function pctDe(d,r){return r>0?Math.round((1-d/r)*100):0}
function esMetodoBs(m){return /m[oó]vil|transfer/i.test(m||'')}
function textoBs(n,modo,r){
  var d=Number(n);
  if(modo==='kitbs')return T.bcv?('≈ '+bs(bsRef(d))+' a tasa BCV ('+bs(T.bcv)+') · sin IVA'):'Precio en dólares, sin IVA';
  if(modo==='ant')return (T.bcv||T.fail)?'<s>'+usd(T.bcv?refDe(d):d)+'</s>':'';
  if(modo==='ref')return T.bcv?usd(r!=null?r:refDe(d)):(T.fail?usd(d):'');
  if(!T.bcv||!T.bin)return '';
  r=r!=null?r:refDe(d);var b=bsRef(r),a=pctDe(d,r);
  if(modo==='card')return (DESC_DIVISAS?'Divisas o efectivo: <strong>'+usd(d)+'</strong>'+(a>0?' (−'+a+'%)':'')+'<br>':'')+'En Bs. (tasa BCV): '+bs(b);
  return '<strong>En bolívares</strong> (Pago Móvil o transferencia): '+usd(r)+' × tasa BCV '+bs(T.bcv)+' = <strong>'+bs(b)+'</strong> + IVA.'+(DESC_DIVISAS?'<br><strong>Pagando en divisas o efectivo</strong> (Zelle, Binance, efectivo): <strong>'+usd(d)+'</strong> + IVA'+(a>0?' — ahorras '+usd(r-d)+' ('+a+'%)':'')+'.':'');
}
function pintarBs(){
  if(!T.bcv&&!T.fail)return;
  if(T.bcv){
    var fr=$('#franja'),pref=VEND.nombre?'Te atiende '+VEND.nombre+' · ':'',ft=pref+'Desde 2007 · Envíos a toda Venezuela · Tasa BCV hoy: '+bs(T.bcv)+' · Precios en dólares, sin IVA';
    if(fr&&fr.textContent!==ft)fr.textContent=ft;
  }
  var k=T.fecha+'|'+T.bcv+'|'+T.fail;
  $$('[data-bs]').forEach(function(e){
    if(e.getAttribute('data-ok')===k)return;
    e.innerHTML=textoBs(e.getAttribute('data-bs'),e.getAttribute('data-modo'));
    e.setAttribute('data-ok',k);
  });
}
function cargarTasas(){
  api('vista_catalogo_tasas?select=fecha,tasa_bcv,tasa_binance').then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(d){
    if(!d||!d[0]){T.fail=true;pintarBs();return}
    T.bcv=parseFloat(d[0].tasa_bcv)||0;T.bin=parseFloat(d[0].tasa_binance)||0;T.fecha=String(d[0].fecha||'');
    if(!T.bcv||!T.bin){T.bcv=T.bin=0;T.fail=true}
    pintarBs();if(typeof pintarC==='function')pintarC();try{resumenPago()}catch(_){}
  }).catch(function(){T.fail=true;pintarBs();try{pintarC()}catch(_){}});
}
try{new MutationObserver(function(){pintarBs()}).observe(document.body,{childList:true,subtree:true})}catch(_){}
setTimeout(function(){if(!T.bcv&&!T.fail){T.fail=true;pintarBs();try{pintarC()}catch(_){}}},6000);
cargarTasas();
var P={};
function guardar(arr){arr.forEach(function(p){P[p.id]=Object.assign(P[p.id]||{},p)})}

/* ===== Tarjeta de producto ===== */
function cardHtml(p){
  var img=okUrl(p.imagen_url),sin=!(p.stock>0),pb=pctBajo(p);
  var tag=sin?'<span class="tag gris">Agotado</span>':(pb>=2?'<span class="tag tag-off">Bajó −'+pb+'%</span>':(p.bajo_de_precio?'<span class="tag">Bajó de precio</span>':''));
  var anterior=(p.bajo_de_precio&&p.precio_anterior_usd&&Number(p.precio_anterior_usd)>Number(p.precio_efectivo_usd))?'<span data-modo="ant" data-bs="'+Number(p.precio_anterior_usd)+'"></span>':'';
  var btn=sin?'<a class="btn btn-verde" target="_blank" rel="noopener" href="'+esc(waUrl('Hola Nicom System, quiero consultar disponibilidad de: '+p.nombre.slice(0,120)))+'">Consultar disponibilidad</a>'
            :'<button class="btn btn-azul" data-add="'+esc(p.id)+'">Agregar al pedido</button>';
  var skuLine=p.sku?'<span class="card-sku">Ref: '+esc(String(p.sku).slice(0,22))+'</span>':'';
  var visual=img?'<img src="'+esc(img)+'" alt="'+esc(limpio(p.nombre))+'" loading="lazy" referrerpolicy="no-referrer" onerror="onImgErr(this,\''+esc(p.id)+'\')">':fichaPh(p);
  return '<article class="card'+(img?'':' card-sf')+'"><button class="card-img" data-open="'+esc(p.id)+'" aria-label="Ver detalle de '+esc(limpio(p.nombre))+'">'+visual+tag+'</button>'
   +'<div class="card-b"><div class="card-meta"><span class="cat">'+esc(p.categoria||'')+'</span>'+skuLine+'</div><h3 data-open="'+esc(p.id)+'">'+esc(limpio(p.nombre))+'</h3>'
   +'<div class="price"><span data-modo="ref" data-bs="'+Number(p.precio_efectivo_usd)+'"></span>'+anterior+'</div><div class="iva">+ IVA · $ ref a tasa BCV</div><div class="iva" data-modo="card" data-bs="'+Number(p.precio_efectivo_usd)+'"></div>'+btn+'</div></article>';
}

/* ===== Hero: lista de productos que bajaron de precio + tasa usada ===== */
var V={i:0,d:[]};
function pintarV(){
  var p=V.d[V.i];if(!p)return;
  var im=okUrl(p.imagen_url),pb=pctBajo(p);
  var tag=pb>=2?'<span class="tag tag-off">Bajó −'+pb+'%</span>':(p.bajo_de_precio?'<span class="tag">Bajó de precio</span>':'');
  $('#vitImg').innerHTML=(im?'<img src="'+esc(im)+'" alt="'+esc(limpio(p.nombre))+'" referrerpolicy="no-referrer" onerror="this.outerHTML=PH">':PH)+tag;
  $('#vitImg').setAttribute('data-open',p.id);
  $('#vitCat').textContent=p.categoria||'';
  $('#vitN').textContent=(V.i+1)+' de '+V.d.length;
  $('#vitNom').textContent=limpio(p.nombre);
  $('#vitPrecio').innerHTML='<span data-modo="ref" data-bs="'+Number(p.precio_efectivo_usd)+'"></span>'+((p.bajo_de_precio&&p.precio_anterior_usd)?'<span data-modo="ant" data-bs="'+Number(p.precio_anterior_usd)+'"></span>':'');
  $('#vitIva').innerHTML='+ IVA · $ ref a tasa BCV<br><span data-modo="card" data-bs="'+Number(p.precio_efectivo_usd)+'"></span>';
  $('#vitAdd').setAttribute('data-add',p.id);
}
function cargarVitrina(){
  return api('vista_catalogo_publico?select='+LIST+'&tenant_slug=eq.'+CFG.slug+'&tiene_fotos=eq.true&stock=gt.0&order=bajo_de_precio.desc,precio_efectivo_usd.desc&limit=6')
  .then(function(r){if(!r.ok)throw 0;return r.json()})
  .then(function(d){
    d=d.filter(function(p){return okUrl(p.imagen_url)});
    if(!d.length)return[];
    guardar(d);V.d=d;V.i=0;pintarV();
    $('#vit').hidden=false;$('#listaP').hidden=true;
    var multi=d.length>1;$('#vitPrev').hidden=$('#vitNext').hidden=!multi;
    return d.map(function(p){return p.id});
  }).catch(function(){return[]});
}
if($('#vit')){
  $('#vitPrev').onclick=function(){V.i=(V.i+V.d.length-1)%V.d.length;pintarV()};
  $('#vitNext').onclick=function(){V.i=(V.i+1)%V.d.length;pintarV()};
}
function cargarBajaron(){
  api('vista_catalogo_publico?select=id,nombre,categoria,imagen_url,stock,precio_efectivo_usd,precio_bs,bajo_de_precio,precio_anterior_usd&tenant_slug=eq.'+CFG.slug+'&bajo_de_precio=eq.true&stock=gt.0&order=precio_efectivo_usd.desc&limit=5')
  .then(function(r){if(!r.ok)throw 0;return r.json()})
  .then(function(d){
    if(!d.length)return;
    guardar(d);
    $('#listaPItems').innerHTML=d.map(function(p){
      return '<button class="pl" data-open="'+esc(p.id)+'"><span class="pn">'+esc(limpio(p.nombre))+'</span><span class="pp"><span data-modo="ant" data-bs="'+Number(p.precio_anterior_usd||0)+'"></span><span data-modo="ref" data-bs="'+Number(p.precio_efectivo_usd)+'"></span></span></button>';
    }).join('');
    $('#listaP').hidden=!$('#vit').hidden;
  }).catch(function(){});
}

/* ===== Conteo de productos por categoría (índice) ===== */
function cargarConteos(){
  if($('#n0')){
    CONTEO.forEach(function(c,i){
      var el=$('#n'+i);if(!el)return;
      api('vista_catalogo_publico?select=id&tenant_slug=eq.'+CFG.slug+'&stock=gt.0&categoria=eq.'+encodeURIComponent(c)+'&limit=1',{Prefer:'count=exact'})
      .then(function(r){var cr=r.headers.get('content-range'),n=cr&&cr.split('/')[1];if(n&&n!=='*'){var nm=Number(n);el.textContent=nm.toLocaleString('es-VE')+(nm===1?' producto':' productos')}})
      .catch(function(){});
    });
  }
  if($('#nOfertas')){
    api('vista_catalogo_publico?select=id&tenant_slug=eq.'+CFG.slug+'&stock=gt.0&bajo_de_precio=eq.true&limit=1',{Prefer:'count=exact'})
    .then(function(r){var cr=r.headers.get('content-range'),n=cr&&cr.split('/')[1];if(n&&n!=='*'){var nm=Number(n);$('#nOfertas').textContent=nm.toLocaleString('es-VE')+(nm===1?' oferta':' ofertas')}})
    .catch(function(){});
  }
}

/* ===== Destacados (variados: evita repetir la vitrina superior) ===== */
function cargarDestacados(vitIds){
  if(!$('#gridDest'))return;
  var p1=api('vista_catalogo_publico?select='+LIST+'&tenant_slug=eq.'+CFG.slug+'&tiene_fotos=eq.true&stock=gt.0&order=bajo_de_precio.desc,precio_efectivo_usd.desc&limit=24').then(function(r){if(!r.ok)throw 0;return r.json()}).catch(function(){return[]});
  var p2=api('vista_catalogo_publico?select='+LIST+'&tenant_slug=eq.'+CFG.slug+'&bajo_de_precio=eq.true&stock=gt.0&order=stock.desc,precio_efectivo_usd.desc&limit=36').then(function(r){if(!r.ok)throw 0;return r.json()}).catch(function(){return[]});
  Promise.all([p1,p2]).then(function(res){
    var fotos=res[0]||[],ofertas=res[1]||[];
    var skipIds={};
    (Array.isArray(vitIds)?vitIds:[]).forEach(function(id){if(id)skipIds[id]=true});
    var elegidos=[],vistos={},cats={};
    fotos.forEach(function(p){
      if(elegidos.length<8&&!vistos[p.id]&&!skipIds[p.id]){elegidos.push(p);vistos[p.id]=true;if(p.categoria)cats[p.categoria]=(cats[p.categoria]||0)+1}
    });
    ofertas.forEach(function(p){
      if(elegidos.length<8&&!vistos[p.id]&&!skipIds[p.id]&&(!cats[p.categoria]||cats[p.categoria]<2)){
        elegidos.push(p);vistos[p.id]=true;if(p.categoria)cats[p.categoria]=(cats[p.categoria]||0)+1
      }
    });
    fotos.concat(ofertas).forEach(function(p){
      if(elegidos.length<8&&!vistos[p.id]&&!skipIds[p.id]){elegidos.push(p);vistos[p.id]=true}
    });
    if(elegidos.length<4){
      fotos.concat(ofertas).forEach(function(p){
        if(elegidos.length<8&&!vistos[p.id]){elegidos.push(p);vistos[p.id]=true}
      });
    }
    if(!elegidos.length){$('#destacados').hidden=true;return}
    guardar(elegidos);$('#gridDest').innerHTML=elegidos.map(cardHtml).join('');
  }).catch(function(){$('#destacados').hidden=true});
}

/* ===== Tienda ===== */
var CAT_FIJA=($('#gridTienda')&&$('#gridTienda').getAttribute('data-cat-fija'))||'';
var S={cat:CAT_FIJA||'',marca:'',q:'',orden:'dest',oferta:false,soloFoto:false,precio:'',off:0,total:null,busy:false,rpcFiltered:null,reqSeq:0};
var ETIQ_PRECIO={'0-50':'Hasta $50','50-150':'$50 a $150','150-500':'$150 a $500','500-':'Más de $500'};
var ORDEN_TIENDA={dest:'tiene_fotos.desc,bajo_de_precio.desc,nombre.asc',bajo:'bajo_de_precio.desc,tiene_fotos.desc,nombre.asc',p_asc:'precio_efectivo_usd.asc,nombre.asc',p_desc:'precio_efectivo_usd.desc,nombre.asc',az:'nombre.asc'};
function coincideMarca(p,m){
  if(!m)return true;
  var n=String(p&&p.nombre||'');
  if(m==='Western Digital')return /\b(western\s+digital|wd)\b/i.test(n);
  var md=marcaDe(p);
  if(md&&md.toLowerCase()===m.toLowerCase())return true;
  var re=new RegExp('(?:^|[^A-Za-z0-9])'+m.replace(/[-\/\\^$*+?.()|[\]{}]/g,'\\$&')+'(?:$|[^A-Za-z0-9])','i');
  return re.test(n);
}
function rangoPrecio(code){
  if(!code)return '';
  var fac=(T.bcv&&T.bin)?(T.bin/T.bcv):1;
  var p=code.split('-'),min=p[0]?Number(p[0])/fac:0,max=p[1]?Number(p[1])/fac:0,f='';
  if(min>0)f+='&precio_efectivo_usd=gte.'+min.toFixed(2);
  if(max>0)f+='&precio_efectivo_usd=lte.'+max.toFixed(2);
  return f;
}
function armarFiltro(){
  var f='tenant_slug=eq.'+CFG.slug+'&stock=gt.0';
  if(S.cat)f+='&categoria=eq.'+encodeURIComponent(S.cat);
  if(S.oferta)f+='&bajo_de_precio=eq.true';
  if(S.soloFoto)f+='&tiene_fotos=eq.true';
  f+=rangoPrecio(S.precio);
  var qCond='',mCond='';
  if(S.q){
    var raw=S.q.replace(/[,()*%\\"']/g,' ').trim().split(/\s+/).join('*');
    var sin=normTxt(raw);
    if(raw){
      qCond='nombre.ilike.*'+raw+'*,sku.ilike.*'+raw+'*';
      if(sin&&sin!==raw.toLowerCase())qCond+=',nombre.ilike.*'+sin+'*';
    }
  }
  if(S.marca){
    var mr=S.marca.replace(/[,()*%\\"']/g,' ').trim();
    if(mr==='Western Digital')mCond='nombre.ilike.*Western Digital*,nombre.ilike.*WD*';
    else if(mr)mCond='nombre.ilike.*'+mr+'*';
  }
  if(qCond&&mCond){
    var mExpr=mCond.indexOf(',')>-1?'or('+mCond+')':mCond;
    f+='&and=('+encodeURIComponent('or('+qCond+'),'+mExpr)+')';
  }else if(qCond){
    f+='&or=('+encodeURIComponent(qCond)+')';
  }else if(mCond){
    if(mCond.indexOf(',')>-1)f+='&or=('+encodeURIComponent(mCond)+')';
    else f+='&'+mCond.replace('ilike.*'+S.marca.replace(/[,()*%\\"']/g,' ').trim()+'*','ilike.*'+encodeURIComponent(S.marca.replace(/[,()*%\\"']/g,' ').trim())+'*');
  }
  return f;
}
function sincronizarUrl(){
  if(!$('#gridTienda'))return;
  try{
    var p=new URLSearchParams();
    if(S.cat&&S.cat!==CAT_FIJA)p.set('cat',S.cat);
    if(S.marca)p.set('marca',S.marca);
    if(S.q)p.set('q',S.q);
    if(S.oferta)p.set('ofertas','1');
    if(S.soloFoto)p.set('fotos','1');
    if(S.precio)p.set('precio',S.precio);
    if(S.orden&&S.orden!=='dest')p.set('orden',S.orden);
    var v=new URLSearchParams(location.search).get('v');
    if(v)p.set('v',v);
    var qs=p.toString();
    history.replaceState(null,'',location.pathname+(qs?'?'+qs:''));
  }catch(_){}
}
function pintarFiltrosActivos(){
  var box=$('#filtrosActivos');if(!box)return;
  var pills=[];
  if(S.cat&&S.cat!==CAT_FIJA)pills.push({k:'cat',lbl:'Categoría: '+S.cat});
  if(S.marca)pills.push({k:'marca',lbl:'Marca: '+S.marca});
  if(S.q)pills.push({k:'q',lbl:'Búsqueda: "'+S.q+'"'});
  if(S.precio)pills.push({k:'precio',lbl:'Precio: '+(ETIQ_PRECIO[S.precio]||S.precio)});
  if(S.oferta)pills.push({k:'oferta',lbl:'Bajaron de precio'});
  if(S.soloFoto)pills.push({k:'soloFoto',lbl:'Solo con foto'});
  if(!pills.length){box.hidden=true;box.innerHTML='';return}
  box.hidden=false;
  box.innerHTML=pills.map(function(x){return '<button type="button" class="f-pill" data-rm-filtro="'+esc(x.k)+'" aria-label="Quitar filtro '+esc(x.lbl)+'">'+esc(x.lbl)+' <b>×</b></button>'}).join('');
}
function actualizarUI(){
  var bo=$('#btnOferta'),bf=$('#btnSoloFoto'),sm=$('#selMarca'),sp=$('#selPrecio'),bl=$('#btnLimpiar'),so=$('#selOrden');
  if(bo)bo.classList.toggle('on',!!S.oferta);
  if(bf)bf.classList.toggle('on',!!S.soloFoto);
  if(sm)sm.value=S.marca||'';
  if(sp)sp.value=S.precio||'';
  if(so)so.value=S.orden||'dest';
  var activo=!!((S.cat&&S.cat!==CAT_FIJA)||S.marca||S.q||S.oferta||S.soloFoto||S.precio||(S.orden&&S.orden!=='dest'));
  if(bl)bl.hidden=!activo;
  pintarFiltrosActivos();
}
function falloTienda(){
  $('#estado').textContent='';
  $('#gridTienda').innerHTML='<div class="vacio" style="grid-column:1/-1">No pudimos cargar el catálogo en este momento.<br>Escríbenos y te atendemos de inmediato por WhatsApp.<br><a class="btn btn-verde" target="_blank" rel="noopener" href="'+esc(waUrl('Hola Nicom System, quiero cotizar: ____.'))+'">Cotizar por WhatsApp</a></div>';
  $('#btnMas').hidden=true;
}
function textoEstado(total){
  if(!total)return '';
  var p=['Mostrando '+Math.min(S.off,total)+' de '+total+' productos'];
  if(S.cat)p.push('en '+S.cat);
  if(S.marca)p.push('· marca '+S.marca);
  if(S.q)p.push('para "'+S.q+'"');
  if(S.oferta)p.push('· bajaron de precio');
  if(S.soloFoto)p.push('· con foto');
  if(S.precio)p.push('· rango filtrado');
  return p.join(' ');
}
function pintarResultados(d,reset,more){
  guardar(d);
  var g=$('#gridTienda');
  if(reset)g.innerHTML='';
  if(!d.length&&S.off===0){
    g.innerHTML='<div class="vacio" style="grid-column:1/-1">No encontramos productos con esos filtros.<br>Dinos qué necesitas y lo conseguimos.<br><a class="btn btn-verde" target="_blank" rel="noopener" href="'+esc(waUrl('Hola Nicom System, estoy buscando: '+(S.q||S.cat||'____')))+'">Preguntar por WhatsApp</a></div>';
  }else g.insertAdjacentHTML('beforeend',d.map(cardHtml).join(''));
  var total=S.total!=null?S.total:S.off;
  $('#estado').textContent=textoEstado(total);
  $('#btnMas').hidden=!more;
  if(reset&&S.q)registrarBusqueda(S.q,total);
}
function rpcBuscar(q,cat,soloFoto,limite,desde){
  return fetch(CFG.url+'/rest/v1/rpc/catalogo_buscar',{
    method:'POST',
    headers:{apikey:CFG.key,Authorization:'Bearer '+CFG.key,'Content-Type':'application/json'},
    body:JSON.stringify({p_slug:CFG.slug,p_q:q,p_categoria:cat||null,p_solo_fotos:!!soloFoto,p_limite:limite,p_desde:desde})
  }).then(function(r){if(!r.ok)throw 0;return r.json()});
}
function ordenarLocal(rows){
  var arr=rows.slice();
  if(S.orden==='p_asc')arr.sort(function(a,b){return Number(a.precio_efectivo_usd)-Number(b.precio_efectivo_usd)});
  else if(S.orden==='p_desc')arr.sort(function(a,b){return Number(b.precio_efectivo_usd)-Number(a.precio_efectivo_usd)});
  else if(S.orden==='az')arr.sort(function(a,b){return String(a.nombre||'').localeCompare(String(b.nombre||''),'es')});
  else if(S.orden==='bajo')arr.sort(function(a,b){return Number(!!b.bajo_de_precio)-Number(!!a.bajo_de_precio)||Number(!!b.imagen_url)-Number(!!a.imagen_url)});
  return arr;
}
function fetchPorIds(ids,extraFiltro){
  if(!ids.length)return Promise.resolve([]);
  var lotes=[];
  for(var i=0;i<ids.length;i+=60)lotes.push(ids.slice(i,i+60));
  return Promise.all(lotes.map(function(ch){
    return api('vista_catalogo_publico?select='+LIST+'&tenant_slug=eq.'+CFG.slug+'&stock=gt.0'+(extraFiltro||'')+'&id=in.('+ch.map(encodeURIComponent).join(',')+')')
      .then(function(r){if(!r.ok)throw 0;return r.json()});
  })).then(function(arr){
    var out=[];arr.forEach(function(a){out=out.concat(a)});return out;
  });
}
function cargarTiendaFallback(reset,seq){
  var ord=ORDEN_TIENDA[S.orden]||ORDEN_TIENDA.dest;
  return api('vista_catalogo_publico?select='+LIST+'&'+armarFiltro()+'&order='+ord+'&limit='+CFG.pagina+'&offset='+S.off,{Prefer:'count=exact'})
  .then(function(r){if(!r.ok)throw 0;var cr=r.headers.get('content-range');if(cr&&cr.indexOf('/')>-1){var t=parseInt(cr.split('/')[1],10);if(!isNaN(t))S.total=t}return r.json()})
  .then(function(d){
    if(seq!==S.reqSeq)return;
    var startOff=S.off;
    S.off+=d.length;
    var more=d.length===CFG.pagina&&(S.total==null||S.off<S.total);
    if(reset&&!d.length)S.off=startOff;
    pintarResultados(d,reset,more);
  });
}
function cargarTienda(reset){
  if(reset){S.off=0;S.total=null;S.rpcFiltered=null;$('#gridTienda').innerHTML='<div class="skel"></div><div class="skel"></div><div class="skel"></div><div class="skel"></div>';$('#btnMas').hidden=true;sincronizarUrl();actualizarUI()}
  else if(S.busy)return;
  var seq=++S.reqSeq;
  S.busy=true;
  var qEfectivo=[S.q,S.marca].filter(Boolean).join(' ').trim();
  var usarRpc=!!qEfectivo;
  var filtroExtra=(S.oferta?'&bajo_de_precio=eq.true':'')+rangoPrecio(S.precio);
  var modoLocal=usarRpc&&(S.oferta||S.precio||S.marca||S.orden!=='dest');
  var prom;
  if(modoLocal){
    if(!reset&&S.rpcFiltered){
      var slice=S.rpcFiltered.slice(S.off,S.off+CFG.pagina);
      S.off+=slice.length;
      pintarResultados(slice,false,S.off<S.rpcFiltered.length);
      S.busy=false;return;
    }
    prom=rpcBuscar(qEfectivo,S.cat,S.soloFoto,120,0).then(function(filas){
      if(seq!==S.reqSeq)return;
      if(!Array.isArray(filas)||!filas.length){S.rpcFiltered=[];S.total=0;S.off=0;pintarResultados([],true,false);return}
      var ids=filas.map(function(f){return f.id});
      var ordenMap={};ids.forEach(function(id,idx){ordenMap[id]=idx});
      return fetchPorIds(ids,filtroExtra).then(function(rows){
        if(seq!==S.reqSeq)return;
        rows.sort(function(a,b){return (ordenMap[a.id]||0)-(ordenMap[b.id]||0)});
        if(S.marca){
          var filtradas=rows.filter(function(p){return coincideMarca(p,S.marca)});
          if(filtradas.length)rows=filtradas;
        }
        rows=ordenarLocal(rows);
        S.rpcFiltered=rows;S.total=rows.length;
        var slice=rows.slice(0,CFG.pagina);
        S.off=slice.length;
        pintarResultados(slice,true,S.off<S.total);
      });
    }).catch(function(){return cargarTiendaFallback(reset,seq)});
  }else if(usarRpc){
    prom=rpcBuscar(qEfectivo,S.cat,S.soloFoto,CFG.pagina,S.off).then(function(filas){
      if(seq!==S.reqSeq)return;
      if(!Array.isArray(filas)||!filas.length){if(reset){S.total=0;S.off=0;pintarResultados([],true,false)}else{$('#btnMas').hidden=true}return}
      var totalRpc=Number(filas[0].total)||filas.length;
      var ids=filas.map(function(f){return f.id});
      var ordenMap={};ids.forEach(function(id,idx){ordenMap[id]=idx});
      return fetchPorIds(ids,'').then(function(rows){
        if(seq!==S.reqSeq)return;
        rows.sort(function(a,b){return (ordenMap[a.id]||0)-(ordenMap[b.id]||0)});
        S.total=totalRpc;
        var prevOff=S.off;
        S.off+=filas.length;
        var more=filas.length===CFG.pagina&&S.off<totalRpc;
        if(reset&&!rows.length)S.off=prevOff;
        pintarResultados(rows,reset,more);
      });
    }).catch(function(){return cargarTiendaFallback(reset,seq)});
  }else{
    prom=cargarTiendaFallback(reset,seq);
  }
  prom.catch(function(){if(seq===S.reqSeq)falloTienda()}).then(function(){if(seq===S.reqSeq)S.busy=false});
}
function pintarChips(){
  $('#chips').innerHTML=['Todos'].concat(CHIPS).map(function(c){
    var on=(c==='Todos'&&!S.cat)||c===S.cat;
    return '<button class="chip'+(on?' on':'')+'" data-chip="'+esc(c==='Todos'?'':c)+'">'+esc(c)+'</button>';
  }).join('');
}
function irTienda(){var t=$('#tienda');if(t)t.scrollIntoView({behavior:'smooth'})}
function filtrarCat(c,ir){
  if(!$('#gridTienda')){location.href='tienda.html?cat='+encodeURIComponent(c);return}
  S.cat=c;S.q='';$('#q').value='';pintarChips();$('#selCat').value=CHIPS.indexOf(c)>-1?'':c;cargarTienda(true);if(ir)irTienda()}
function filtrarMarca(m,ir){
  if(!$('#gridTienda')){location.href='tienda.html?marca='+encodeURIComponent(m);return}
  S.marca=m;cargarTienda(true);if(ir)irTienda()}
function buscar(t){
  if(!$('#gridTienda')){location.href='tienda.html?q='+encodeURIComponent(t.trim().slice(0,60));return}
  S.q=t.trim();S.cat='';$('#q').value=S.q;pintarChips();$('#selCat').value='';cargarTienda(true)}
if($('#gridTienda')){
  $('#chips').addEventListener('click',function(e){var b=e.target.closest('[data-chip]');if(b)filtrarCat(b.getAttribute('data-chip'))});
  $('#selCat').onchange=function(){if(this.value)filtrarCat(this.value)};
  if($('#selMarca'))$('#selMarca').onchange=function(){S.marca=this.value||'';cargarTienda(true)};
  if($('#selOrden'))$('#selOrden').onchange=function(){S.orden=this.value||'dest';cargarTienda(true)};
  if($('#btnOferta'))$('#btnOferta').onclick=function(){S.oferta=!S.oferta;cargarTienda(true)};
  if($('#btnSoloFoto'))$('#btnSoloFoto').onclick=function(){S.soloFoto=!S.soloFoto;cargarTienda(true)};
  if($('#selPrecio'))$('#selPrecio').onchange=function(){S.precio=this.value||'';cargarTienda(true)};
  if($('#btnLimpiar'))$('#btnLimpiar').onclick=function(){
    S.cat=CAT_FIJA||'';S.marca='';S.q='';S.orden='dest';S.oferta=false;S.soloFoto=false;S.precio='';
    $('#q').value='';if($('#selCat'))$('#selCat').value='';pintarChips();cargarTienda(true);
  };
  $('#formBuscar').onsubmit=function(e){e.preventDefault();cerrarTodosAc();buscar($('#q').value)};
  $('#btnMas').onclick=function(){cargarTienda(false)};
}
if($('#formHero'))$('#formHero').onsubmit=function(e){e.preventDefault();cerrarTodosAc();buscar($('#qHero').value);irTienda()};
function cargarCategorias(){
  api('vista_catalogo_categorias?select=categoria&tenant_slug=eq.'+CFG.slug+'&order=categoria.asc').then(function(r){return r.json()}).then(function(d){
    var s=$('#selCat');d.forEach(function(x){if(x.categoria&&CHIPS.indexOf(x.categoria)<0){var o=document.createElement('option');o.value=x.categoria;o.textContent=x.categoria;s.appendChild(o)}});
    if(S.cat&&CHIPS.indexOf(S.cat)<0)s.value=S.cat;
  }).catch(function(){});
}

/* ===== Inteligencia de ventas: registro de búsquedas, vendedor y testimonios reales ===== */
var busqTimer=null,busqEnv={};
function registrarBusqueda(texto,total){
  var t=String(texto||'').trim();
  if(t.length<3)return;
  var resN=Math.max(0,parseInt(total,10)||0);
  var k=normTxt(t)+'|'+(resN>0?1:0);
  if(busqEnv[k])return;
  clearTimeout(busqTimer);
  busqTimer=setTimeout(function(){
    if(busqEnv[k])return;
    busqEnv[k]=true;
    try{
      fetch(CFG.url+'/rest/v1/rpc/catalogo_registrar_busqueda',{
        method:'POST',
        keepalive:true,
        headers:{apikey:CFG.key,Authorization:'Bearer '+CFG.key,'Content-Type':'application/json'},
        body:JSON.stringify({p_slug:CFG.slug,p_texto:t.slice(0,120),p_resultados:resN})
      }).catch(function(){});
    }catch(_){}
  },1800);
}
function cargarVendedor(){
  var vc=vendedor();if(!vc)return;
  fetch(CFG.url+'/rest/v1/rpc/vendedor_publico',{
    method:'POST',
    headers:{apikey:CFG.key,Authorization:'Bearer '+CFG.key,'Content-Type':'application/json'},
    body:JSON.stringify({p_slug:CFG.slug,p_codigo:vc})
  }).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(data){
    var v=Array.isArray(data)?data[0]:data;
    if(!v||!v.whatsapp)return;
    var wa=String(v.whatsapp).replace(/\D/g,'');
    if(wa.length>=10)CFG.wa=wa;
    VEND.codigo=vc;VEND.nombre=String(v.nombre||'').trim();
    aplicarWaBotones();
    var fr=$('#franja');
    if(fr&&!T.bcv&&VEND.nombre)fr.textContent='Te atiende '+VEND.nombre+' · Desde 2007 · Envíos a toda Venezuela · Precios en dólares, sin IVA';
    else pintarBs();
  }).catch(function(){});
}
function cargarTestimonios(){
  var sec=$('#secTestimonios'),grid=$('#gridTestimonios');
  if(!sec||!grid)return;
  api('vista_catalogo_testimonios?select=*&tenant_slug=eq.'+CFG.slug+'&limit=6')
  .then(function(r){if(!r.ok)throw 0;return r.json()})
  .then(function(rows){
    if(!Array.isArray(rows)||!rows.length)return;
    grid.innerHTML=rows.map(function(t){
      return '<article class="test-card"><p class="test-txt">“'+esc(String(t.texto||''))+'”</p><div class="test-aut">— '+esc(String(t.nombre_cliente||'Cliente'))+(t.producto_nombre?' · <span>'+esc(limpio(t.producto_nombre))+'</span>':'')+'</div></article>';
    }).join('');
    sec.hidden=false;
  }).catch(function(){});
}

/* ===== Autocompletar en vivo (portada y tienda) ===== */
var AC_CACHE={},acTimers={};
function cerrarTodosAc(){$$('.ac-box').forEach(function(b){b.hidden=true;b.innerHTML=''})}
function pintarAc(box,rows,total,txt,irDirecto){
  if(!rows.length){
    registrarBusqueda(txt,0);
    box.innerHTML='<div class="ac-msg">Sin resultados para "'+esc(txt)+'".</div>'
      +'<button type="button" class="ac-foot" data-ac-wa="'+esc(txt)+'">Preguntar por WhatsApp →</button>';
    box.hidden=false;return;
  }
  var html=rows.map(function(p,idx){
    var img=okUrl(p.imagen_url),mk=marcaDe(p),meta=[p.categoria,mk].filter(Boolean).join(' · ');
    var prUsd=Number(p.precio_efectivo_usd||0),rUsd=T.bcv?refDe(prUsd):prUsd;
    var prTxt=T.bcv?usd(rUsd):(T.fail?usd(prUsd):'');
    var bsTxt=T.bcv?bs(bsRef(rUsd)):'';
    var thumb=img?'<img src="'+esc(img)+'" alt="" referrerpolicy="no-referrer" onerror="this.remove()">':svgCat(p.categoria);
    return '<button type="button" class="ac-it" role="option" data-ac-idx="'+idx+'" data-open="'+esc(p.id)+'">'
      +'<span class="ac-thumb">'+thumb+'</span>'
      +'<span class="ac-info"><span class="ac-nom">'+esc(limpio(p.nombre))+'</span>'
      +(meta?'<span class="ac-meta">'+esc(meta)+'</span>':'')+'</span>'
      +'<span class="ac-pr">'+esc(prTxt)+(bsTxt?'<small>'+esc(bsTxt)+'</small>':'')+'</span>'
      +'</button>';
  }).join('');
  html+='<button type="button" class="ac-foot" data-ac-all="'+esc(txt)+'"'+(irDirecto?' data-ac-ir="1"':'')+'>Ver todos los '+Number(total||rows.length).toLocaleString('es-VE')+' resultados para "'+esc(txt)+'" →</button>';
  box.innerHTML=html;
  box.hidden=false;
}
function initAutocompletar(inpSel,boxSel,irDirecto){
  var inp=$(inpSel),box=$(boxSel);if(!inp||!box)return;
  var seq=0,idxAct=-1;
  function marcar(n){
    var its=box.querySelectorAll('.ac-it');if(!its.length){idxAct=-1;return}
    idxAct=(n+its.length)%its.length;
    its.forEach(function(el,i){el.classList.toggle('act',i===idxAct)});
  }
  function consultar(txt){
    var k=normTxt(txt);
    var mySeq=++seq;
    if(AC_CACHE[k]){var c=AC_CACHE[k];pintarAc(box,c.rows,c.total,txt,irDirecto);idxAct=-1;return}
    box.innerHTML='<div class="ac-msg">Buscando…</div>';box.hidden=false;
    rpcBuscar(txt,'',false,6,0).then(function(filas){
      if(mySeq!==seq)return;
      if(!Array.isArray(filas)||!filas.length){AC_CACHE[k]={rows:[],total:0};pintarAc(box,[],0,txt,irDirecto);idxAct=-1;return}
      var total=Number(filas[0].total)||filas.length;
      var ids=filas.map(function(f){return f.id});
      var ord={};ids.forEach(function(id,i){ord[id]=i});
      return fetchPorIds(ids,'').then(function(rows){
        if(mySeq!==seq)return;
        rows.sort(function(a,b){return (ord[a.id]||0)-(ord[b.id]||0)});
        guardar(rows);
        AC_CACHE[k]={rows:rows,total:total};
        pintarAc(box,rows,total,txt,irDirecto);idxAct=-1;
      });
    }).catch(function(){if(mySeq===seq){box.hidden=true;box.innerHTML=''}});
  }
  inp.addEventListener('input',function(){
    var txt=inp.value.trim();
    clearTimeout(acTimers[inpSel]);
    if(txt.length<2){seq++;box.hidden=true;box.innerHTML='';idxAct=-1;return}
    acTimers[inpSel]=setTimeout(function(){consultar(txt)},220);
  });
  inp.addEventListener('keydown',function(e){
    if(box.hidden)return;
    var its=box.querySelectorAll('.ac-it');
    if(e.key==='ArrowDown'&&its.length){e.preventDefault();marcar(idxAct+1)}
    else if(e.key==='ArrowUp'&&its.length){e.preventDefault();marcar(idxAct<0?its.length-1:idxAct-1)}
    else if(e.key==='Enter'&&idxAct>=0&&its[idxAct]){e.preventDefault();var id=its[idxAct].getAttribute('data-open');cerrarTodosAc();if(id)abrirProducto(id)}
    else if(e.key==='Escape'){box.hidden=true;idxAct=-1}
  });
  inp.addEventListener('focus',function(){
    var txt=inp.value.trim();
    if(txt.length>=2&&AC_CACHE[normTxt(txt)]){var c=AC_CACHE[normTxt(txt)];pintarAc(box,c.rows,c.total,txt,irDirecto)}
  });
}

/* ===== Clics: categoría, marca, filtro activo, sugerencia, abrir detalle, agregar ===== */
document.addEventListener('click',function(e){
  var wr=e.target.closest('[data-wa-rapido]');if(wr){
    var wid=wr.getAttribute('data-wa-rapido'),wp=P[wid];
    if(wp){
      var sv=null;try{sv=JSON.parse(localStorage.getItem('nicom_cliente')||'null')}catch(_){}
      try{
        fetch(CFG.url+'/functions/v1/registrar-lead-catalogo',{
          method:'POST',
          keepalive:true,
          headers:{'Content-Type':'application/json',apikey:CFG.key,Authorization:'Bearer '+CFG.key},
          body:JSON.stringify({tenant_slug:CFG.slug,items:[{producto_id:wp.id,nombre:wp.nombre,cantidad:1,precio_efectivo_usd:Number(wp.precio_efectivo_usd||0)}],total_usd:Number(wp.precio_efectivo_usd||0),mensaje:wp._waMsg||'',origen:'web-rapido',cliente_nombre:(sv&&sv.nom)||null,cliente_telefono:(sv&&sv.tel)||null,vendedor_codigo:vendedor()})
        }).catch(function(){});
      }catch(_){}
    }
    return;
  }
  var rs=e.target.closest('[data-restock-id]');if(rs){
    var rid=rs.getAttribute('data-restock-id'),rp=P[rid],inp=$('#restockTel'),msgEl=$('#restockMsg');
    if(!rp||!inp||!msgEl)return;
    var tel=inp.value.trim();
    if(tel.replace(/\D/g,'').length<7){msgEl.className='restock-msg err';msgEl.textContent='Escribe un número de WhatsApp válido.';inp.focus();return}
    rs.disabled=true;inp.disabled=true;msgEl.className='restock-msg';msgEl.textContent='Guardando…';
    fetch(CFG.url+'/functions/v1/registrar-aviso-restock',{
      method:'POST',
      headers:{'Content-Type':'application/json',apikey:CFG.key,Authorization:'Bearer '+CFG.key},
      body:JSON.stringify({tenant_slug:CFG.slug,producto_id:rid,producto_nombre:rp.nombre,cliente_telefono:tel})
    }).then(function(r){return r.json()}).then(function(data){
      if(!data||data.ok!==true)throw new Error((data&&data.error)||'Error');
      var bx=$('#restockBox');
      if(bx)bx.innerHTML='<div class="restock-msg ok">Listo, te avisaremos por WhatsApp cuando vuelva a haber stock.</div>';
    }).catch(function(){
      msgEl.className='restock-msg err';msgEl.textContent='No se pudo guardar en este momento. Intenta de nuevo o escríbenos por WhatsApp.';
      rs.disabled=false;inp.disabled=false;
    });
    return;
  }
  var vp=e.target.closest('[data-ver-pedido]');if(vp){$('#toast').classList.remove('on');abrirC(true);return}
  var rm=e.target.closest('[data-rm-filtro]');if(rm){
    var k=rm.getAttribute('data-rm-filtro');
    if(k==='cat'){S.cat='';pintarChips();if($('#selCat'))$('#selCat').value=''}
    else if(k==='marca')S.marca='';
    else if(k==='q'){S.q='';if($('#q'))$('#q').value=''}
    else if(k==='precio')S.precio='';
    else if(k==='oferta')S.oferta=false;
    else if(k==='soloFoto')S.soloFoto=false;
    cargarTienda(true);return;
  }
  var aa=e.target.closest('[data-ac-all]');if(aa){cerrarTodosAc();var qt=aa.getAttribute('data-ac-all');buscar(qt);if(aa.getAttribute('data-ac-ir'))irTienda();return}
  var aw=e.target.closest('[data-ac-wa]');if(aw){cerrarTodosAc();window.open(waUrl('Hola Nicom System, estoy buscando: '+aw.getAttribute('data-ac-wa')),'_blank','noopener');return}
  if(!e.target.closest('.ac-wrap'))cerrarTodosAc();
  var a=e.target.closest('[data-add]');if(a){agregar(a.getAttribute('data-add'));return}
  var mk=e.target.closest('[data-marca]');if(mk){filtrarMarca(mk.getAttribute('data-marca'),true);return}
  var c=e.target.closest('[data-cat]');if(c){filtrarCat(c.getAttribute('data-cat'),true);return}
  var s=e.target.closest('[data-q]');if(s){buscar(s.getAttribute('data-q'));irTienda();return}
  var o=e.target.closest('[data-open]');if(o){if(o.closest('.ac-box'))cerrarTodosAc();abrirProducto(o.getAttribute('data-open'))}
});

/* ===== Detalle de producto ===== */
function enlaceProducto(id){
  var base=location.origin+location.pathname.replace(/[^/]*$/,'tienda.html');
  var u=base+'?producto='+encodeURIComponent(id);
  var v=vendedor();if(v)u+='&v='+encodeURIComponent(v);
  return u;
}
var prodSeq=0;
function cargarRelacionados(q,seq){
  if(!q||!q.categoria)return;
  api('vista_catalogo_publico?select='+LIST+'&tenant_slug=eq.'+CFG.slug+'&categoria=eq.'+encodeURIComponent(q.categoria)+'&id=neq.'+encodeURIComponent(q.id)+'&stock=gt.0&order=tiene_fotos.desc,bajo_de_precio.desc,precio_efectivo_usd.asc&limit=16')
  .then(function(r){if(!r.ok)throw 0;return r.json()})
  .then(function(rows){
    if(seq!==prodSeq||!Array.isArray(rows)||!rows.length)return;
    var base=Number(q.precio_efectivo_usd||0);
    rows.sort(function(a,b){
      var af=okUrl(a.imagen_url)?1:0,bf=okUrl(b.imagen_url)?1:0;
      if(af!==bf)return bf-af;
      return Math.abs(Number(a.precio_efectivo_usd||0)-base)-Math.abs(Number(b.precio_efectivo_usd||0)-base);
    });
    var rel=rows.slice(0,4);
    guardar(rel);
    var box=$('#prodRel');if(!box)return;
    box.hidden=false;
    box.innerHTML='<h3>También te puede interesar en '+esc(q.categoria)+'</h3><div class="rel-grid">'
      +rel.map(function(p){
        var im=okUrl(p.imagen_url),nm=limpio(p.nombre),pr=Number(p.precio_efectivo_usd||0);
        var vis=im?'<img src="'+esc(im)+'" alt="'+esc(nm)+'" loading="lazy" referrerpolicy="no-referrer" onerror="onImgErr(this,\''+esc(p.id)+'\')">':fichaPh(p);
        return '<button type="button" class="rel-card" data-open="'+esc(p.id)+'">'
          +'<div class="rel-img">'+vis+'</div>'
          +'<div class="rel-nom">'+esc(nm)+'</div>'
          +'<div class="rel-pr"><span data-modo="ref" data-bs="'+pr+'"></span></div>'
          +'</button>';
      }).join('')+'</div>';
  }).catch(function(){});
}
function abrirProducto(id){
  var d=$('#dlgProd'),b=$('#prodBody'),mySeq=++prodSeq;
  b.innerHTML='<button class="x" data-close aria-label="Cerrar">×</button><p>Cargando…</p>';
  if(!d.open)d.showModal();
  d.scrollTop=0;
  api('vista_catalogo_publico?select=*&tenant_slug=eq.'+CFG.slug+'&id=eq.'+encodeURIComponent(id)+'&limit=1').then(function(r){return r.json()}).then(function(rows){
    if(mySeq!==prodSeq)return;
    if(!rows.length){b.innerHTML='<button class="x" data-close aria-label="Cerrar">×</button><p>Este producto ya no está disponible.</p>';return}
    var q=rows[0];guardar([q]);
    /* Prioriza imagen_url (la que ya carga en el listado) y agrega el resto sin repetir, con respaldo si alguna falla */
    var rawFotos=[];
    if(okUrl(q.imagen_url))rawFotos.push(okUrl(q.imagen_url));
    if(Array.isArray(q.fotos_todas))q.fotos_todas.forEach(function(u){var x=okUrl(u);if(x&&rawFotos.indexOf(x)<0)rawFotos.push(x)});
    var fotos=rawFotos;
    var pares=paresEspec(q.especificaciones),sp='';
    if(pares.length)sp='<h3 class="spec-t">Características</h3><div class="spec">'+pares.map(function(x){return'<div><span>'+esc(x[0])+'</span><span>'+esc(x[1])+'</span></div>'}).join('')+'</div>';
    var st=Number(q.stock||0),sin=!(st>0),pb=pctBajo(q);
    var stBadge=sin?'<span class="stock-pill stock-out">Agotado</span>':(st===1?'<span class="stock-pill stock-low">Última unidad</span>':(st<=3?'<span class="stock-pill stock-low">Últimas '+st+' unidades</span>':'<span class="stock-pill stock-ok">Disponible · envío a toda Venezuela y delivery en Caracas</span>'));
    var enCart=C.filter(function(x){return x.id===q.id})[0];
    var addTxt=enCart?'✓ En tu pedido ('+enCart.qty+') · Agregar otra':'Agregar al pedido';
    var anterior=(q.bajo_de_precio&&q.precio_anterior_usd&&Number(q.precio_anterior_usd)>Number(q.precio_efectivo_usd))?'<span data-modo="ant" data-bs="'+Number(q.precio_anterior_usd)+'"></span>':'';
    var nomLimpio=limpio(q.nombre);
    var rUsd=T.bcv?refDe(q.precio_efectivo_usd):Number(q.precio_efectivo_usd);
    var waMsg='Hola Nicom System, quiero pedir este producto:\n• '+nomLimpio.slice(0,120)+(q.sku?'\n• Ref: '+q.sku:'')+'\n• Precio: '+usd(rUsd)+(T.bcv?' (≈ '+bs(bsRef(rUsd))+' a tasa BCV '+bs(T.bcv)+')':'')+' + IVA\n¿Está disponible?';
    q._waMsg=waMsg;
    var savedTel='';try{var sc=JSON.parse(localStorage.getItem('nicom_cliente')||'null');savedTel=sc&&sc.tel?String(sc.tel):''}catch(_){}
    var badge=pb>=2?'<span class="tag-inline">Bajó −'+pb+'%</span>':(q.bajo_de_precio?'<span class="tag-inline">Bajó de precio</span>':'');
    var acciones=sin
      ?'<a class="btn btn-verde" target="_blank" rel="noopener" href="'+esc(waUrl('Hola Nicom System, quiero consultar disponibilidad de: '+nomLimpio.slice(0,120)))+'"><svg class="wa" viewBox="0 0 24 24"><use href="#iwa"/></svg>Consultar disponibilidad</a>'
      :'<button class="btn btn-azul" data-add="'+esc(q.id)+'" data-cerrar>'+addTxt+'</button>'
       +'<a class="btn btn-verde" target="_blank" rel="noopener" data-wa-rapido="'+esc(q.id)+'" href="'+esc(waUrl(waMsg))+'"><svg class="wa" viewBox="0 0 24 24"><use href="#iwa"/></svg>Pedir solo este por WhatsApp</a>';
    var restockBox=sin
      ?'<div class="restock-box" id="restockBox"><div class="restock-tit">Avísame por WhatsApp cuando llegue</div><div class="restock-f"><input type="tel" id="restockTel" inputmode="tel" maxlength="20" placeholder="Ej: 0424 234 2204" value="'+esc(savedTel)+'"><button type="button" class="btn btn-azul btn-sm" data-restock-id="'+esc(q.id)+'">Avísame</button></div><div class="restock-msg" id="restockMsg"></div></div>'
      :'';
    b.innerHTML='<button class="x" data-close aria-label="Cerrar">×</button><h2>'+esc(nomLimpio)+'</h2>'
     +'<div class="big'+(fotos[0]?'':' big-ph')+'" id="big">'+(fotos[0]?'<img id="bigImg" src="'+esc(fotos[0])+'" alt="'+esc(nomLimpio)+'" referrerpolicy="no-referrer">':fichaPh(q))+'</div>'
     +(fotos.length>1?'<div class="gal">'+fotos.map(function(f){return'<img src="'+esc(f)+'" alt="" loading="lazy" referrerpolicy="no-referrer" data-foto="'+esc(f)+'" onerror="this.remove()">'}).join('')+'</div>':'')
     +stBadge
     +'<div class="price" style="margin-top:10px"><span data-modo="ref" data-bs="'+Number(q.precio_efectivo_usd)+'"></span>'+anterior+badge+'</div><div class="iva">+ IVA · $ ref a tasa BCV'+(q.sku?' · Ref: '+esc(q.sku):'')+'</div><div class="iva" data-modo="full" data-bs="'+Number(q.precio_efectivo_usd)+'"></div>'
     +'<div class="prod-acc">'+acciones+'<button type="button" class="btn btn-borde btn-copiar" data-copiar-prod="'+esc(q.id)+'">Copiar enlace para compartir</button></div>'
     +restockBox
     +'<div class="prod-trust">Garantía en todos los equipos · Delivery en Caracas y envíos nacionales · Confirmas disponibilidad antes de pagar.</div>'
     +(q.descripcion?'<div class="desc">'+esc(String(q.descripcion).slice(0,900))+'</div>':'')+sp
     +'<div class="rel-box" id="prodRel" hidden></div>';
    var bigImg=$('#bigImg');
    if(bigImg){
      var fIdx=0;
      bigImg.onerror=function(){
        fIdx++;
        if(fIdx<fotos.length)this.src=fotos[fIdx];
        else{this.parentNode.classList.add('big-ph');this.outerHTML=fichaPh(q)}
      };
    }
    try{
      var p=new URLSearchParams(location.search);p.set('producto',id);
      history.replaceState(null,'',location.pathname+'?'+p.toString());
    }catch(_){}
    cargarRelacionados(q,mySeq);
  }).catch(function(){if(mySeq===prodSeq)b.innerHTML='<button class="x" data-close aria-label="Cerrar">×</button><p>No pudimos cargar el detalle. Escríbenos por WhatsApp y te ayudamos.</p>'});
}
document.addEventListener('click',function(e){
  var f=e.target.closest('[data-foto]');if(f){var bg=$('#big');bg.classList.remove('big-ph');bg.innerHTML='<img src="'+esc(f.getAttribute('data-foto'))+'" alt="" referrerpolicy="no-referrer" onerror="this.outerHTML=PH">'}
  var cp=e.target.closest('[data-copiar-prod]');if(cp){copiarTexto(enlaceProducto(cp.getAttribute('data-copiar-prod')));return}
  if(e.target.closest('[data-close]')){var d=e.target.closest('dialog');if(d)d.close()}
  if(e.target.closest('[data-cerrar]'))$('#dlgProd').close();
});
$('#dlgProd').addEventListener('close',function(){
  try{
    var p=new URLSearchParams(location.search);
    if(p.has('producto')){p.delete('producto');var qs=p.toString();history.replaceState(null,'',location.pathname+(qs?'?'+qs:''))}
  }catch(_){}
});
['#dlgProd','#dlgPago'].forEach(function(s){$(s).addEventListener('click',function(e){if(e.target===this)this.close()})});

/* ===== Carrito (LocalStorage) ===== */
var C=[];
try{C=JSON.parse(localStorage.getItem('nicom_carrito')||'[]');if(!Array.isArray(C))C=[]}catch(_){C=[]}
function guardarC(){try{localStorage.setItem('nicom_carrito',JSON.stringify(C))}catch(_){}pintarC()}
function agregar(id){
  var p=P[id];if(!p||!(p.stock>0))return;
  var it=C.filter(function(x){return x.id===id})[0];
  if(it){if(it.qty<p.stock)it.qty++;else{toast('Máximo disponible: '+p.stock);return}}
  else C.push({id:id,nombre:p.nombre,precio:Number(p.precio_efectivo_usd),bs:Number(p.precio_bs||0),img:okUrl(p.imagen_url),qty:1,stock:p.stock});
  guardarC();toast('Agregado al pedido',true);
}
function totales(){var u=0,b=0,n=0,r=0;C.forEach(function(x){u+=x.precio*x.qty;b+=x.bs*x.qty;n+=x.qty;r+=refDe(x.precio*x.qty)});return{u:u,b:b,n:n,r:Math.round(r*100)/100}}
function pintarC(){
  var t=totales(),n=$('#cartN');n.textContent=t.n||'';n.setAttribute('data-n',t.n);
  var box=$('#items');
  if(!C.length){box.innerHTML='<div class="vacio" style="margin-top:16px">Tu pedido está vacío.<br>Agrega productos desde la tienda.</div>';$('#footCarrito').style.display='none';return}
  $('#footCarrito').style.display='';
  box.innerHTML=C.map(function(x,i){
    return '<div class="it"><div class="im">'+(x.img?'<img src="'+esc(x.img)+'" alt="">':PH)+'</div><div><div class="n">'+esc(limpio(x.nombre))+'</div><div class="q"><button data-q2="-1" data-i="'+i+'" aria-label="Menos">−</button><span>'+x.qty+'</span><button data-q2="1" data-i="'+i+'" aria-label="Más">+</button><button class="del" data-del="'+i+'">Quitar</button></div></div><strong>'+usd(T.bcv?refDe(x.precio*x.qty):x.precio*x.qty)+'</strong></div>';
  }).join('');
  $('#totUsd').textContent=usd(T.bcv?t.r:t.u);
  $('#totBs').innerHTML=T.bcv?textoBs(t.u,'full',t.r)+'<br>Sin IVA; el IVA va en factura aparte. No pagas ahora.':'Sin IVA. No pagas ahora: el monto en Bs. te lo damos al confirmar.';
}
$('#items').addEventListener('click',function(e){
  var q=e.target.closest('[data-q2]'),d=e.target.closest('[data-del]');
  if(q){var it=C[+q.getAttribute('data-i')],v=+q.getAttribute('data-q2');if(!it)return;
    if(v>0&&it.qty>=it.stock){toast('Máximo disponible: '+it.stock);return}
    it.qty+=v;if(it.qty<1)C.splice(+q.getAttribute('data-i'),1);guardarC()}
  if(d){C.splice(+d.getAttribute('data-del'),1);guardarC()}
});
function abrirC(o){$('#drawer').classList.toggle('open',o);$('#ov').classList.toggle('open',o);$('#drawer').setAttribute('aria-hidden',!o)}
$('#btnCarrito').onclick=function(){abrirC(true)};
$('#cerrarCarrito').onclick=$('#ov').onclick=function(){abrirC(false)};
$('#btnVaciar').onclick=function(){if(confirm('¿Vaciar tu pedido?')){C=[];guardarC()}};
document.addEventListener('keydown',function(e){if(e.key==='Escape')abrirC(false)});

/* ===== Pago y envío del pedido por WhatsApp (+ registro del lead) ===== */
function resumenPago(){
  var t=totales(),m=(document.querySelector('input[name=metodo]:checked')||{}).value||'',ok=!!T.bcv,h1,h2;
  if(esMetodoBs(m)){
    if(ok){
      h1=t.n+' producto(s) · Total a pagar en bolívares: <strong>'+bs(bsRef(t.r))+'</strong> (= '+usd(t.r)+' × tasa BCV '+bs(T.bcv)+') + IVA';
      h2='Pagas <strong>'+bs(bsRef(t.r))+'</strong> (= $ ref '+usd(t.r)+' × tasa BCV '+bs(T.bcv)+') + IVA.'+(DESC_DIVISAS?'<br>Si pagas en divisas o efectivo (Zelle, Binance, efectivo): <strong>'+usd(t.u)+'</strong> + IVA — ahorras '+usd(t.r-t.u)+' ('+pctDe(t.u,t.r)+'%).':'');
    }else{h1=t.n+' producto(s) · El monto en Bs. te lo confirmamos por WhatsApp';h2='Pagas en bolívares a tasa BCV del día. Te confirmamos el monto exacto por WhatsApp.'}
  }else{
    var tot=(DESC_DIVISAS||!ok)?t.u:t.r;
    h1=t.n+' producto(s) · Total a pagar en '+esc(m||'divisas o efectivo')+': <strong>'+usd(tot)+'</strong> + IVA'+(DESC_DIVISAS&&ok&&t.r>t.u?' ($ ref '+usd(t.r)+': ahorras '+usd(t.r-t.u)+', '+pctDe(t.u,t.r)+'%)':'');
    h2='Pagas <strong>'+usd(tot)+'</strong> en '+esc(m||'divisas o efectivo')+' + IVA. Te confirmamos el monto final y los datos de pago por WhatsApp.'+(DESC_DIVISAS&&ok&&t.r>t.u?' Ahorras <strong>'+usd(t.r-t.u)+'</strong> ('+pctDe(t.u,t.r)+'%) frente a $ ref '+usd(t.r)+' a tasa BCV.':'');
  }
  $('#resPago').innerHTML=h1;var r2=$('#resPago2');if(r2)r2.innerHTML=h2;
}
document.addEventListener('change',function(e){if(e.target&&e.target.name==='metodo')resumenPago()});
$('#btnPagar').onclick=function(){
  var t=totales();if(!t.n)return;
  try{
    var saved=JSON.parse(localStorage.getItem('nicom_cliente')||'null');
    if(saved){
      if(!$('#pNombre').value&&saved.nom)$('#pNombre').value=saved.nom;
      if(!$('#pTel').value&&saved.tel)$('#pTel').value=saved.tel;
      if(!$('#pZona').value&&saved.zona)$('#pZona').value=saved.zona;
    }
  }catch(_){}
  resumenPago();
  $('#ePago').textContent='';abrirC(false);$('#dlgPago').showModal();
};
$('#btnEnviar').onclick=function(){
  var nom=$('#pNombre').value.trim(),tel=$('#pTel').value.trim(),zona=$('#pZona').value.trim();
  var ent=(document.querySelector('input[name=entrega]:checked')||{}).value||'delivery';
  var er=function(m,el){$('#ePago').textContent=m;try{$('#ePago').scrollIntoView({block:'center',behavior:'smooth'})}catch(_){}if(el)el.focus({preventScroll:true});return false};
  if(nom.length<2)return er('Escribe tu nombre para identificar tu pedido.',$('#pNombre'));
  if(tel.replace(/\D/g,'').length<7)return er('Escribe tu WhatsApp para confirmarte el pedido.',$('#pTel'));
  var d={},linea='';
  if(ent==='courier'){
    var cr=document.querySelector('input[name=courier]:checked'),mod=(document.querySelector('input[name=cmod]:checked')||{}).value||'';
    var cFb=$('#cFallback');
    if(!cr&&!(cFb&&cFb.value.trim()))return er('Elige el courier con el que quieres recibir tu pedido.');
    if(!mod)return er('Elige si retiras en la agencia o lo recibes a domicilio.');
    var ofi=$('#cOficina').value.trim(),est=$('#dEstado').value,mun=$('#dMun').value,par=$('#dPar').value;
    var rn=$('#rNombre').value.trim(),rc=$('#rCedula').value.replace(/[^0-9A-Za-z]/g,''),dir=$('#dDir').value.trim(),ref=$('#dRef').value.trim(),map=$('#dMapa').value.trim();
    if(mod==='oficina'&&ofi.length<3)return er('Escribe en qué ciudad o agencia quieres retirar.',$('#cOficina'));
    if(!est)return er('Elige el estado de destino.',$('#dEstado'));
    if(!mun)return er('Elige el municipio.',$('#dMun'));
    if(!par)return er('Elige la parroquia.',$('#dPar'));
    if(mod==='domicilio'&&dir.length<6)return er('Escribe la dirección completa para la entrega a domicilio.',$('#dDir'));
    if(rn.length<3)return er('Escribe el nombre completo de quien recibe.',$('#rNombre'));
    if(rc.replace(/\D/g,'').length<5)return er('Escribe la cédula de quien recibe.',$('#rCedula'));
    if(map&&!/^https:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps|(www\.)?google\.[a-z.]+\/maps|maps\.google\.[a-z.]+)/i.test(map))return er('El enlace de Google Maps no parece válido. Déjalo vacío o pega el enlace que da Google Maps al compartir.',$('#dMapa'));
    var cn=cr?cr.getAttribute('data-n'):cFb.value.trim();
    d={courier_id:cr?cr.value:null,courier_modalidad:mod,courier_oficina:mod==='oficina'?ofi:null,dest_estado:est,dest_municipio:mun,dest_parroquia:par,dest_direccion:dir||null,dest_referencia:ref||null,dest_mapa_url:map||null,receptor_nombre:rn,receptor_cedula:rc};
    zona=par+', '+mun+', '+est;
    linea='Entrega: Envío nacional por '+cn+' ('+(mod==='oficina'?'retiro en agencia: '+ofi:'a domicilio')+')'
      +'\nDestino: '+zona+(dir?'\nDirección: '+dir:'')+(ref?'\nReferencia: '+ref:'')+(map?'\nUbicación: '+map:'')
      +'\nRecibe: '+rn+' · C.I. '+rc;
  }else{
    var cmu=$('#cMunicipio').value,cpa=$('#cParroquia').value;
    if(!cmu)return er('Elige el municipio donde recibes el pedido.',$('#cMunicipio'));
    if(!cpa)return er('Elige la parroquia.',$('#cParroquia'));
    if(zona.length<2)return er('Escribe tu urbanización o sector.',$('#pZona'));
    zona=zona+', '+cpa+', '+cmu;
    var pf=(document.querySelector('input[name=pref]:checked')||{}).value||'Nicom',tercero=pf!=='Nicom';
    var dd=$('#vDir').value.trim(),vm=$('#vMapa').value.trim();
    if(tercero&&!$('#pAcepta').checked)return er('Para elegir '+PREFN[pf]+' debes aceptar el aviso de responsabilidad, o elige "Delivery de Nicom".',$('#pAcepta'));
    if(vm&&!/^https:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps|(www\.)?google\.[a-z.]+\/maps|maps\.google\.[a-z.]+)/i.test(vm))return er('El enlace de Google Maps no parece válido. Déjalo vacío o pega el enlace que da Google Maps al compartir.',$('#vMapa'));
    d={entrega_preferencia:pf,acepta_terceros:tercero?true:null,dest_direccion:dd||null,dest_mapa_url:vm||null};
    linea='Entrega: Delivery en Caracas — '+zona+(dd?'\nDirección y referencia: '+dd:'')+(vm?'\nUbicación: '+vm:'')
      +'\nDelivery: '+(tercero?PREFN[pf]+' (elegido por el cliente; acepta que la responsabilidad del traslado es del servicio)':'de Nicom');
  }
  $('#ePago').textContent='';
  try{localStorage.setItem('nicom_cliente',JSON.stringify({nom:nom,tel:tel,zona:ent==='delivery'?$('#pZona').value.trim():''}))}catch(_){}
  var m=(document.querySelector('input[name=metodo]:checked')||{}).value||'';
  var t=totales();
  var msg='Hola Nicom System, quiero solicitar este pedido:\n'+C.map(function(x){return '• '+x.qty+' x '+x.nombre.slice(0,80)+' — '+usd(T.bcv?refDe(x.precio*x.qty):x.precio*x.qty)}).join('\n')
    +(T.bcv?'\n\nTotal ($ ref a tasa BCV): '+usd(t.r)+' (sin IVA)\nEn bolívares (tasa BCV '+bs(T.bcv)+' del '+T.fecha+'): '+bs(bsRef(t.r))+(DESC_DIVISAS?'\nPagando en divisas o efectivo: '+usd(t.u)+' (ahorras '+usd(t.r-t.u)+', '+pctDe(t.u,t.r)+'%)':''):'\n\nTotal pagando en divisas o efectivo: '+usd(t.u)+' (sin IVA)')
    +'\nMétodo de pago: '+m+'\nNombre: '+nom+'\nWhatsApp: '+tel+'\n'+linea;
  var cuerpo={tenant_slug:CFG.slug,items:C.map(function(x){return{producto_id:x.id,nombre:x.nombre,cantidad:x.qty,precio_efectivo_usd:x.precio}}),total_usd:t.u,mensaje:msg,origen:'web',cliente_nombre:nom,cliente_telefono:tel,metodo_pago:m,entrega_tipo:ent,entrega_zona:zona,vendedor_codigo:vendedor()};
  for(var k in d)cuerpo[k]=d[k];
  try{fetch(CFG.url+'/functions/v1/registrar-lead-catalogo',{method:'POST',keepalive:true,headers:{'Content-Type':'application/json',apikey:CFG.key,Authorization:'Bearer '+CFG.key},body:JSON.stringify(cuerpo)}).catch(function(){})}catch(_){}
  window.open(waUrl(msg),'_blank','noopener');
  $('#dlgPago').close();
};

/* ===== Datos de entrega: delivery en Caracas (preferencia + aviso) y envío nacional (courier + destino) ===== */
var PREFN={Nicom:'Delivery de Nicom',Yango:'Yango',Yummy:'Yummy',Ridery:'Ridery',Privado:'Motorizado privado'};
var ENVST={cour:null,geo:null};
function optsSel(arr,ph){return '<option value="">'+ph+'</option>'+arr.map(function(x){return '<option>'+esc(x)+'</option>'}).join('')}
function mapaAyuda(id){
  return '<div class="mapa-acc"><button type="button" class="btn-mapa" data-gps="'+id+'">📍 Usar mi ubicación actual</button>'
    +'<a class="btn-mapa" href="https://www.google.com/maps" target="_blank" rel="noopener">🗺️ Abrir Google Maps</a></div>'
    +'<p class="sub" id="'+id+'Msg">En Google Maps toca Compartir → Copiar enlace y pégalo arriba.</p>'
}
function ubicacionActual(id){
  var msg=$('#'+id+'Msg'),campo=$('#'+id);
  if(!navigator.geolocation){msg.textContent='Tu navegador no permite obtener la ubicación. Abre Google Maps, copia el enlace y pégalo arriba.';return}
  msg.textContent='Buscando tu ubicación… acepta el permiso que te pide el navegador.';
  navigator.geolocation.getCurrentPosition(function(p){
    campo.value='https://www.google.com/maps?q='+p.coords.latitude.toFixed(6)+','+p.coords.longitude.toFixed(6);
    msg.textContent='Listo: agregamos tu ubicación actual. Si no es donde recibirás el pedido, bórrala y pega otro enlace.';
  },function(){
    msg.textContent='No pudimos obtener tu ubicación (falta el permiso). Abre Google Maps, copia el enlace y pégalo arriba.';
  },{enableHighAccuracy:true,timeout:15000,maximumAge:60000});
}
var GCAR={'Libertador':'Distrito Capital','Chacao':'Miranda','Baruta':'Miranda','El Hatillo':'Miranda','Sucre':'Miranda'};
function cargarGeo(cb){
  if(ENVST.geo){cb(ENVST.geo);return}
  if(ENVST.geoCb){ENVST.geoCb.push(cb);return}
  ENVST.geoCb=[cb];
  fetch('venezuela.json?v=1').then(function(r){return r.json()}).then(function(g){ENVST.geo=g;var l=ENVST.geoCb;ENVST.geoCb=null;l.forEach(function(f){f(g)})})
    .catch(function(){ENVST.geoCb=null;var m=$('#cMunicipio'),s=$('#dEstado');if(m)m.innerHTML='<option value="">No se pudo cargar la lista, recarga la página</option>';if(s)s.innerHTML='<option value="">No se pudo cargar la lista, recarga la página</option>'})
}
function montarEnvio(){
  var z=$('#pZona');if(!z||$('#envBloque'))return;
  var h=document.createElement('div');h.id='envBloque';
  h.addEventListener('click',function(e){var g=e.target.closest('[data-gps]');if(g)ubicacionActual(g.getAttribute('data-gps'))});
  h.innerHTML=
   '<div id="bDel">'
  +'<label for="cMunicipio" class="lb">Municipio</label><select id="cMunicipio"><option value="">Cargando…</option></select>'
  +'<label for="cParroquia" class="lb">Parroquia</label><select id="cParroquia" disabled><option value="">Primero elige el municipio</option></select>'
  +'<div id="zonaSlot"></div>'
  +'<label for="vDir" class="lb">Dirección y punto de referencia <span class="op">(opcional)</span></label><input id="vDir" maxlength="250" placeholder="Ej: Calle 3, edif. Sol, piso 2 · frente a la panadería">'
  +'<label for="vMapa" class="lb">Enlace de Google Maps <span class="op">(opcional)</span></label><input id="vMapa" inputmode="url" maxlength="300" placeholder="Pega aquí el enlace de tu ubicación">'
  +mapaAyuda('vMapa')
  +'<p class="lb">¿Con quién prefieres el delivery?</p><div class="metodos" id="prefs">'
  +'<label><input type="radio" name="pref" value="Nicom" checked><span>Delivery de Nicom <small class="rec">Recomendado</small><small class="sub">Nicom se encarga y responde por tu entrega.</small></span></label>'
  +['Yango','Yummy','Ridery','Privado'].map(function(k){return '<label><input type="radio" name="pref" value="'+k+'"><span>'+PREFN[k]+'</span></label>'}).join('')
  +'</div>'
  +'<div class="aviso" id="avisoTer" hidden><strong>Aviso importante:</strong> si eliges Yango, Yummy, Ridery o un motorizado privado, el traslado lo hace ese servicio. Nicom prepara tu pedido y se lo entrega al conductor, pero <strong>no se hace responsable</strong> por retrasos, daños, pérdida ni trato durante el traslado. Si quieres que Nicom responda por tu entrega, elige <em>Delivery de Nicom</em>.'
  +'<label class="ck"><input type="checkbox" id="pAcepta"><span>Entiendo y acepto este aviso.</span></label></div>'
  +'<p class="sub">El costo del delivery te lo confirmamos por WhatsApp según tu zona y la hora.</p>'
  +'</div>'
  +'<div id="bCour" hidden>'
  +'<p class="lb">Elige tu courier</p><div class="metodos" id="listaCour"><p class="sub">Cargando couriers…</p></div>'
  +'<p class="lb">¿Cómo lo recibes?</p><div class="metodos"><label><input type="radio" name="cmod" value="oficina"><span>Retiro en agencia del courier</span></label><label><input type="radio" name="cmod" value="domicilio"><span>Entrega a domicilio</span></label></div>'
  +'<div id="bOfi" hidden><label for="cOficina" class="lb">Ciudad o agencia donde retiras</label><input id="cOficina" maxlength="150" placeholder="Ej: Agencia Valencia Centro"></div>'
  +'<label for="dEstado" class="lb">Estado</label><select id="dEstado"><option value="">Cargando…</option></select>'
  +'<label for="dMun" class="lb">Municipio</label><select id="dMun" disabled><option value="">Primero elige el estado</option></select>'
  +'<label for="dPar" class="lb">Parroquia</label><select id="dPar" disabled><option value="">Primero elige el municipio</option></select>'
  +'<label for="dDir" class="lb">Dirección <span class="op" id="opDir">(solo si es a domicilio)</span></label><textarea id="dDir" maxlength="280" rows="2" placeholder="Calle, edificio o casa, número"></textarea>'
  +'<label for="dRef" class="lb">Punto de referencia <span class="op">(opcional)</span></label><input id="dRef" maxlength="250" placeholder="Ej: al lado del banco">'
  +'<label for="dMapa" class="lb">Enlace de Google Maps <span class="op">(opcional)</span></label><input id="dMapa" inputmode="url" maxlength="300" placeholder="Pega aquí el enlace de tu ubicación">'
  +mapaAyuda('dMapa')
  +'<p class="lb">¿Quién recibe el pedido?</p>'
  +'<input id="rNombre" autocomplete="name" maxlength="100" placeholder="Nombre completo">'
  +'<input id="rCedula" inputmode="text" maxlength="14" placeholder="Cédula (Ej: V12345678)" style="margin-top:8px">'
  +'<p class="sub">El costo del envío te lo confirmamos por WhatsApp antes de despachar. La agencia puede pedir la cédula al entregar.</p>'
  +'</div>';
  z.parentNode.insertBefore(h,z.nextSibling);
  var lz=$('#lblZona');lz.textContent='Urbanización o sector';lz.className='lb';z.placeholder='Ej: Urb. La Florida, calle 3';
  $('#zonaSlot').appendChild(lz);$('#zonaSlot').appendChild(z);
  $('#cMunicipio').addEventListener('change',function(){var g=ENVST.geo,m=this.value,p=$('#cParroquia');if(!m||!g){p.innerHTML='<option value="">Primero elige el municipio</option>';p.disabled=true;return}p.innerHTML=optsSel(g[GCAR[m]][m],'Elige la parroquia');p.disabled=false});
  cargarGeo(function(g){$('#cMunicipio').innerHTML=optsSel(Object.keys(GCAR),'Elige el municipio')});
  $('#prefs').addEventListener('change',function(){var p=(document.querySelector('input[name=pref]:checked')||{}).value;$('#avisoTer').hidden=(p==='Nicom');if(p==='Nicom')$('#pAcepta').checked=false});
  document.querySelectorAll('input[name=cmod]').forEach(function(r){r.addEventListener('change',function(){var o=r.value==='oficina';$('#bOfi').hidden=!o;$('#opDir').textContent=o?'(opcional)':'(obligatoria a domicilio)'})});
  $('#dEstado').addEventListener('change',function(){var g=ENVST.geo,e=this.value,m=$('#dMun');$('#dPar').innerHTML='<option value="">Primero elige el municipio</option>';$('#dPar').disabled=true;if(!e||!g){m.innerHTML='<option value="">Primero elige el estado</option>';m.disabled=true;return}m.innerHTML=optsSel(Object.keys(g[e]).sort(function(a,b){return a.localeCompare(b,'es')}),'Elige el municipio');m.disabled=false});
  $('#dMun').addEventListener('change',function(){var g=ENVST.geo,e=$('#dEstado').value,m=this.value,p=$('#dPar');if(!m||!g){p.innerHTML='<option value="">Primero elige el municipio</option>';p.disabled=true;return}p.innerHTML=optsSel(g[e][m],'Elige la parroquia');p.disabled=false});
}
function cargarEnvioNacional(){
  if(!ENVST.cour){ENVST.cour='cargando';
    api('couriers?select=id,nombre,recomendado,orden,nota&tenant_id=eq.'+CFG.tid+'&order=orden').then(function(r){return r.json()}).then(function(a){
      if(!Array.isArray(a)||!a.length)throw 0;
      $('#listaCour').innerHTML=a.map(function(c){return '<label><input type="radio" name="courier" value="'+esc(c.id)+'" data-n="'+esc(c.nombre)+'"><span>'+esc(c.nombre)+(c.recomendado?' <small class="rec">Recomendado</small>':'')+(c.nota?'<small class="sub">'+esc(c.nota)+'</small>':'')+'</span></label>'}).join('');ENVST.cour='ok';
    }).catch(function(){ENVST.cour=null;$('#listaCour').innerHTML='<input id="cFallback" maxlength="60" placeholder="Escribe el courier que prefieres (Ej: Tealca, MRW, Zoom)">'});
  }
  cargarGeo(function(g){if($('#dEstado').options.length<=1)$('#dEstado').innerHTML=optsSel(Object.keys(g).sort(function(a,b){return a.localeCompare(b,'es')}),'Elige el estado')});
}
montarEnvio();
$('#entregas').addEventListener('change',function(){
  var c=(document.querySelector('input[name=entrega]:checked')||{}).value==='courier';
  $('#bCour').hidden=!c;$('#bDel').hidden=c;$('#pZona').hidden=c;$('#lblZona').hidden=c;
  if(c)cargarEnvioNacional();
});


/* ===== Enlace de vendedor (?v=codigo): se recuerda para asignarle el pedido ===== */
(function(){var v=new URLSearchParams(location.search).get('v');if(v&&/^[A-Za-z0-9_-]{1,20}$/.test(v)){try{localStorage.setItem('nicom_v',v)}catch(_){}}})();
function vendedor(){try{return localStorage.getItem('nicom_v')||null}catch(_){return null}}

/* ===== Formulario de contacto (validación + WhatsApp) ===== */
if($('#formContacto'))$('#formContacto').onsubmit=function(e){
  e.preventDefault();
  var n=$('#cNombre').value.trim(),t=$('#cTel').value.trim(),m=$('#cMsg').value.trim(),ok=true;
  $('#eNombre').textContent=n.length<2?(ok=false,'Escribe tu nombre.'):'';
  $('#eTel').textContent=t.replace(/\D/g,'').length<7?(ok=false,'Escribe un teléfono válido.'):'';
  $('#eMsg').textContent=m.length<5?(ok=false,'Cuéntanos brevemente qué necesitas.'):'';
  if(!ok)return;
  window.open(waUrl('Hola Nicom System, soy '+n+' ('+t+'). Me interesa: '+$('#cInteres').value+'.\n'+m),'_blank','noopener');
};

/* ===== Fotos reales automáticas en tarjetas de categoría de portada ===== */
function cargarFotosCategorias(){
  var nodos=$$('[data-cat-foto]');if(!nodos.length)return;
  function buscarUno(cats,idx,el){
    if(idx>=cats.length)return;
    var cat=cats[idx];
    api('vista_catalogo_publico?select=nombre,imagen_url&tenant_slug=eq.'+CFG.slug+'&tiene_fotos=eq.true&stock=gt.0&categoria=eq.'+encodeURIComponent(cat)+'&order=bajo_de_precio.desc,precio_efectivo_usd.desc&limit=1')
    .then(function(r){if(!r.ok)throw 0;return r.json()})
    .then(function(rows){
      var u=rows&&rows[0]&&okUrl(rows[0].imagen_url);
      if(!u){buscarUno(cats,idx+1,el);return}
      var ico=el.querySelector('.sol-ico');
      var im=document.createElement('img');
      im.className='sol-real-img';
      im.src=u;
      im.alt=limpio(rows[0].nombre||cat);
      im.loading='lazy';
      im.setAttribute('referrerpolicy','no-referrer');
      im.onerror=function(){this.remove();if(ico)ico.style.display='';el.classList.remove('con-foto')};
      if(ico)ico.style.display='none';
      el.classList.add('con-foto');
      el.insertBefore(im,el.firstChild);
    }).catch(function(){buscarUno(cats,idx+1,el)});
  }
  nodos.forEach(function(el){
    var cat=el.getAttribute('data-cat-foto');
    var lista=cat==='Laptops'?['Laptops','Impresoras','Monitores','Desktops']:[cat];
    buscarUno(lista,0,el);
  });
}

/* ===== Arranque ===== */
pintarC();
cargarVendedor();
cargarTestimonios();
initAutocompletar('#qHero','#acHero',true);
initAutocompletar('#q','#acTienda',false);
if($('#vit')){cargarVitrina().then(function(ids){cargarDestacados(ids)});cargarBajaron()}else{cargarDestacados([])}
cargarConteos();cargarFotosCategorias();
if($('#gridTienda')){
  var qs0=new URLSearchParams(location.search),c0=qs0.get('cat'),m0=qs0.get('marca'),q0=qs0.get('q'),of0=qs0.get('ofertas'),ft0=qs0.get('fotos'),pr0=qs0.get('precio'),or0=qs0.get('orden');
  if(c0)S.cat=c0.slice(0,60);
  else if(CAT_FIJA)S.cat=CAT_FIJA;
  if(m0)S.marca=m0.slice(0,40).trim();
  if(q0){S.q=q0.slice(0,60).trim();$('#q').value=S.q}
  if(of0==='1'||of0==='true')S.oferta=true;
  if(ft0==='1'||ft0==='true')S.soloFoto=true;
  if(pr0&&/^(0-50|50-150|150-500|500-)$/.test(pr0))S.precio=pr0;
  if(or0&&ORDEN_TIENDA[or0])S.orden=or0;
  pintarChips();cargarCategorias();cargarTienda(true);
}
(function(){var id=new URLSearchParams(location.search).get('producto');if(id&&/^[0-9a-f-]{36}$/i.test(id))abrirProducto(id)})();
