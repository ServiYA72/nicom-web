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
var CHIPS=['Cámaras y CCTV','Control de acceso','UPS y energía','Redes','Laptops','Desktops','Monitores','Impresoras','Componentes de PC','Almacenamiento y memoria','Audio y sonido','Accesorios','Software y licencias'];
var CONTEO=['Cámaras y CCTV','Control de acceso','UPS y energía','Redes','Software y licencias','Laptops'];
var LIST='id,nombre,categoria,imagen_url,stock,precio_efectivo_usd,precio_bs,bajo_de_precio,precio_anterior_usd';

var $=function(s){return document.querySelector(s)};
var $$=function(s){return Array.prototype.slice.call(document.querySelectorAll(s))};
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function okUrl(u){return typeof u==='string'&&/^https:\/\//i.test(u)?u:''}
function usd(n){return '$'+Number(n).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})}
function bs(n){return 'Bs. '+Number(n).toLocaleString('es-VE',{minimumFractionDigits:2,maximumFractionDigits:2})}
function waUrl(t){return 'https://wa.me/'+CFG.wa+'?text='+encodeURIComponent(t)}
function toast(t){var e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(function(){e.classList.remove('on')},2200)}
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
/* Producto sin foto: se muestra el logo de Nicom en tenue */
var PH='<img class="phl" src="img/logo-nicom.png" alt="">';

/* ===== WhatsApp en todos los botones con data-wa ===== */
$$('[data-wa]').forEach(function(a){a.href=waUrl(a.getAttribute('data-wa'));a.target='_blank'});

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
  var img=okUrl(p.imagen_url),sin=!(p.stock>0);
  var tag=sin?'<span class="tag gris">Agotado</span>':(p.bajo_de_precio?'<span class="tag">Bajó de precio</span>':'');
  var anterior=(p.bajo_de_precio&&p.precio_anterior_usd)?'<span data-modo="ant" data-bs="'+Number(p.precio_anterior_usd)+'"></span>':'';
  var btn=sin?'<a class="btn btn-verde" target="_blank" rel="noopener" href="'+esc(waUrl('Hola Nicom System, quiero consultar disponibilidad de: '+p.nombre.slice(0,120)))+'">Consultar disponibilidad</a>'
            :'<button class="btn btn-azul" data-add="'+esc(p.id)+'">Agregar al pedido</button>';
  return '<article class="card"><button class="card-img" data-open="'+esc(p.id)+'" aria-label="Ver detalle de '+esc(limpio(p.nombre))+'">'+(img?'<img src="'+esc(img)+'" alt="'+esc(limpio(p.nombre))+'" loading="lazy" referrerpolicy="no-referrer" onerror="this.outerHTML=PH">':PH)+tag+'</button>'
   +'<div class="card-b"><span class="cat">'+esc(p.categoria||'')+'</span><h3 data-open="'+esc(p.id)+'">'+esc(limpio(p.nombre))+'</h3>'
   +'<div class="price"><span data-modo="ref" data-bs="'+Number(p.precio_efectivo_usd)+'"></span>'+anterior+'</div><div class="iva">+ IVA · $ ref a tasa BCV</div><div class="iva" data-modo="card" data-bs="'+Number(p.precio_efectivo_usd)+'"></div>'+btn+'</div></article>';
}

/* ===== Hero: lista de productos que bajaron de precio + tasa usada ===== */
var V={i:0,d:[]};
function pintarV(){
  var p=V.d[V.i];if(!p)return;
  var im=okUrl(p.imagen_url);
  $('#vitImg').innerHTML=im?'<img src="'+esc(im)+'" alt="'+esc(limpio(p.nombre))+'" referrerpolicy="no-referrer" onerror="this.outerHTML=PH">':PH;
  $('#vitImg').setAttribute('data-open',p.id);
  $('#vitCat').textContent=p.categoria||'';
  $('#vitN').textContent=(V.i+1)+' de '+V.d.length;
  $('#vitNom').textContent=limpio(p.nombre);
  $('#vitPrecio').innerHTML='<span data-modo="ref" data-bs="'+Number(p.precio_efectivo_usd)+'"></span>'+((p.bajo_de_precio&&p.precio_anterior_usd)?'<span data-modo="ant" data-bs="'+Number(p.precio_anterior_usd)+'"></span>':'');
  $('#vitIva').innerHTML='+ IVA · $ ref a tasa BCV<br><span data-modo="card" data-bs="'+Number(p.precio_efectivo_usd)+'"></span>';
  $('#vitAdd').setAttribute('data-add',p.id);
}
function cargarVitrina(){
  api('vista_catalogo_publico?select='+LIST+'&tenant_slug=eq.'+CFG.slug+'&tiene_fotos=eq.true&stock=gt.0&order=bajo_de_precio.desc,precio_efectivo_usd.desc&limit=6')
  .then(function(r){if(!r.ok)throw 0;return r.json()})
  .then(function(d){
    d=d.filter(function(p){return okUrl(p.imagen_url)});
    if(!d.length)return;
    guardar(d);V.d=d;V.i=0;pintarV();
    $('#vit').hidden=false;$('#listaP').hidden=true;
    var multi=d.length>1;$('#vitPrev').hidden=$('#vitNext').hidden=!multi;
  }).catch(function(){});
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
  if(!$('#n0'))return;
  CONTEO.forEach(function(c,i){
    api('vista_catalogo_publico?select=id&tenant_slug=eq.'+CFG.slug+'&stock=gt.0&categoria=eq.'+encodeURIComponent(c)+'&limit=1',{Prefer:'count=exact'})
    .then(function(r){var cr=r.headers.get('content-range'),n=cr&&cr.split('/')[1];if(n&&n!=='*'){var nm=Number(n);$('#n'+i).textContent=nm.toLocaleString('es-VE')+(nm===1?' producto':' productos')}})
    .catch(function(){});
  });
}

/* ===== Destacados (con foto y stock) ===== */
function cargarDestacados(){
  if(!$('#gridDest'))return;
  api('vista_catalogo_publico?select='+LIST+'&tenant_slug=eq.'+CFG.slug+'&tiene_fotos=eq.true&stock=gt.0&order=bajo_de_precio.desc,precio_efectivo_usd.desc&limit=8')
  .then(function(r){if(!r.ok)throw 0;return r.json()})
  .then(function(d){
    if(!d.length){$('#destacados').hidden=true;return}
    guardar(d);$('#gridDest').innerHTML=d.map(cardHtml).join('');
  }).catch(function(){$('#destacados').hidden=true});
}

/* ===== Tienda ===== */
var S={cat:'',q:'',orden:'dest',off:0,total:null,busy:false};
var ORDEN_TIENDA={dest:'tiene_fotos.desc,nombre.asc',p_asc:'precio_efectivo_usd.asc,nombre.asc',p_desc:'precio_efectivo_usd.desc,nombre.asc',az:'nombre.asc'};
function armarFiltro(){
  var f='tenant_slug=eq.'+CFG.slug+'&stock=gt.0';
  if(S.cat)f+='&categoria=eq.'+encodeURIComponent(S.cat);
  if(S.q){var t=S.q.replace(/[,()*%\\"']/g,' ').trim().split(/\s+/).join('*');if(t)f+='&or=('+encodeURIComponent('nombre.ilike.*'+t+'*,sku.ilike.*'+t+'*')+')'}
  return f;
}
function falloTienda(){
  $('#estado').textContent='';
  $('#gridTienda').innerHTML='<div class="vacio" style="grid-column:1/-1">No pudimos cargar el catálogo en este momento.<br>Escríbenos y te atendemos de inmediato por WhatsApp.<br><a class="btn btn-verde" target="_blank" rel="noopener" href="'+esc(waUrl('Hola Nicom System, quiero cotizar: ____.'))+'">Cotizar por WhatsApp</a></div>';
  $('#btnMas').hidden=true;
}
function cargarTienda(reset){
  if(S.busy)return;S.busy=true;
  if(reset){S.off=0;S.total=null;$('#gridTienda').innerHTML='<div class="skel"></div><div class="skel"></div><div class="skel"></div><div class="skel"></div>';$('#btnMas').hidden=true}
  var ord=ORDEN_TIENDA[S.orden]||ORDEN_TIENDA.dest;
  api('vista_catalogo_publico?select='+LIST+'&'+armarFiltro()+'&order='+ord+'&limit='+CFG.pagina+'&offset='+S.off,{Prefer:'count=exact'})
  .then(function(r){if(!r.ok)throw 0;var cr=r.headers.get('content-range');if(cr&&cr.indexOf('/')>-1){var t=parseInt(cr.split('/')[1],10);if(!isNaN(t))S.total=t}return r.json()})
  .then(function(d){
    guardar(d);
    var g=$('#gridTienda');
    if(reset)g.innerHTML='';
    if(!d.length&&S.off===0){
      g.innerHTML='<div class="vacio" style="grid-column:1/-1">No encontramos productos con esa búsqueda.<br>Dinos qué necesitas y lo conseguimos.<br><a class="btn btn-verde" target="_blank" rel="noopener" href="'+esc(waUrl('Hola Nicom System, estoy buscando: '+(S.q||S.cat||'____')))+'">Preguntar por WhatsApp</a></div>';
    }else g.insertAdjacentHTML('beforeend',d.map(cardHtml).join(''));
    S.off+=d.length;
    var total=S.total!=null?S.total:S.off;
    $('#estado').textContent=total?('Mostrando '+Math.min(S.off,total)+' de '+total+' productos'+(S.cat?' en '+S.cat:'')+(S.q?' para "'+S.q+'"':'')):'';
    $('#btnMas').hidden=!(d.length===CFG.pagina&&(S.total==null||S.off<S.total));
  }).catch(falloTienda).then(function(){S.busy=false});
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
function buscar(t){
  if(!$('#gridTienda')){location.href='tienda.html?q='+encodeURIComponent(t.trim().slice(0,60));return}
  S.q=t.trim();S.cat='';$('#q').value=S.q;pintarChips();$('#selCat').value='';cargarTienda(true)}
if($('#gridTienda')){
  $('#chips').addEventListener('click',function(e){var b=e.target.closest('[data-chip]');if(b)filtrarCat(b.getAttribute('data-chip'))});
  $('#selCat').onchange=function(){if(this.value)filtrarCat(this.value)};
  if($('#selOrden'))$('#selOrden').onchange=function(){S.orden=this.value||'dest';cargarTienda(true)};
  $('#formBuscar').onsubmit=function(e){e.preventDefault();buscar($('#q').value)};
  $('#btnMas').onclick=function(){cargarTienda(false)};
}
if($('#formHero'))$('#formHero').onsubmit=function(e){e.preventDefault();buscar($('#qHero').value);irTienda()};
function cargarCategorias(){
  api('vista_catalogo_categorias?select=categoria&tenant_slug=eq.'+CFG.slug+'&order=categoria.asc').then(function(r){return r.json()}).then(function(d){
    var s=$('#selCat');d.forEach(function(x){if(x.categoria&&CHIPS.indexOf(x.categoria)<0){var o=document.createElement('option');o.value=x.categoria;o.textContent=x.categoria;s.appendChild(o)}});
    if(S.cat&&CHIPS.indexOf(S.cat)<0)s.value=S.cat;
  }).catch(function(){});
}

/* ===== Clics: categoría, búsqueda sugerida, abrir detalle, agregar ===== */
document.addEventListener('click',function(e){
  var a=e.target.closest('[data-add]');if(a){agregar(a.getAttribute('data-add'));return}
  var c=e.target.closest('[data-cat]');if(c){filtrarCat(c.getAttribute('data-cat'),true);return}
  var s=e.target.closest('[data-q]');if(s){buscar(s.getAttribute('data-q'));irTienda();return}
  var o=e.target.closest('[data-open]');if(o){abrirProducto(o.getAttribute('data-open'))}
});

/* ===== Detalle de producto ===== */
function abrirProducto(id){
  var d=$('#dlgProd'),b=$('#prodBody');
  b.innerHTML='<button class="x" data-close aria-label="Cerrar">×</button><p>Cargando…</p>';
  if(!d.open)d.showModal();
  api('vista_catalogo_publico?select=*&tenant_slug=eq.'+CFG.slug+'&id=eq.'+encodeURIComponent(id)+'&limit=1').then(function(r){return r.json()}).then(function(rows){
    if(!rows.length){b.innerHTML='<button class="x" data-close aria-label="Cerrar">×</button><p>Este producto ya no está disponible.</p>';return}
    var q=rows[0];guardar([q]);
    /* Prioriza imagen_url (la que ya carga en el listado) y agrega el resto sin repetir, con respaldo si alguna falla */
    var rawFotos=[];
    if(okUrl(q.imagen_url))rawFotos.push(okUrl(q.imagen_url));
    if(Array.isArray(q.fotos_todas))q.fotos_todas.forEach(function(u){var x=okUrl(u);if(x&&rawFotos.indexOf(x)<0)rawFotos.push(x)});
    var fotos=rawFotos;
    var pares=paresEspec(q.especificaciones),sp='';
    if(pares.length)sp='<h3 class="spec-t">Características</h3><div class="spec">'+pares.map(function(x){return'<div><span>'+esc(x[0])+'</span><span>'+esc(x[1])+'</span></div>'}).join('')+'</div>';
    var sin=!(q.stock>0);
    b.innerHTML='<button class="x" data-close aria-label="Cerrar">×</button><h2>'+esc(limpio(q.nombre))+'</h2>'
     +'<div class="big" id="big">'+(fotos[0]?'<img id="bigImg" src="'+esc(fotos[0])+'" alt="'+esc(limpio(q.nombre))+'" referrerpolicy="no-referrer">':PH)+'</div>'
     +(fotos.length>1?'<div class="gal">'+fotos.map(function(f){return'<img src="'+esc(f)+'" alt="" loading="lazy" referrerpolicy="no-referrer" data-foto="'+esc(f)+'" onerror="this.remove()">'}).join('')+'</div>':'')
     +'<div class="price" style="margin-top:14px"><span data-modo="ref" data-bs="'+Number(q.precio_efectivo_usd)+'"></span></div><div class="iva">+ IVA · $ ref a tasa BCV'+(q.sku?' · Ref: '+esc(q.sku):'')+'</div><div class="iva" data-modo="full" data-bs="'+Number(q.precio_efectivo_usd)+'"></div>'
     +(q.descripcion?'<div class="desc">'+esc(String(q.descripcion).slice(0,900))+'</div>':'')+sp
     +(sin?'<a class="btn btn-verde" style="width:100%;margin-top:16px" target="_blank" rel="noopener" href="'+esc(waUrl('Hola Nicom System, quiero consultar disponibilidad de: '+q.nombre.slice(0,120)))+'">Consultar disponibilidad</a>'
          :'<button class="btn btn-azul" style="width:100%;margin-top:16px" data-add="'+esc(q.id)+'" data-cerrar>Agregar al pedido</button>');
    var bigImg=$('#bigImg');
    if(bigImg){
      var fIdx=0;
      bigImg.onerror=function(){
        fIdx++;
        if(fIdx<fotos.length)this.src=fotos[fIdx];
        else this.outerHTML=PH;
      };
    }
    var url=location.pathname+'?producto='+encodeURIComponent(id);try{history.replaceState(null,'',url)}catch(_){}
  }).catch(function(){b.innerHTML='<button class="x" data-close aria-label="Cerrar">×</button><p>No pudimos cargar el detalle. Escríbenos por WhatsApp y te ayudamos.</p>'});
}
document.addEventListener('click',function(e){
  var f=e.target.closest('[data-foto]');if(f){$('#big').innerHTML='<img src="'+esc(f.getAttribute('data-foto'))+'" alt="" referrerpolicy="no-referrer" onerror="this.outerHTML=PH">'}
  if(e.target.closest('[data-close]')){var d=e.target.closest('dialog');if(d)d.close()}
  if(e.target.closest('[data-cerrar]'))$('#dlgProd').close();
});
$('#dlgProd').addEventListener('close',function(){try{if(location.search)history.replaceState(null,'',location.pathname)}catch(_){}});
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
  guardarC();toast('Agregado al pedido');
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

/* ===== Arranque ===== */
pintarC();
if($('#vit')){cargarVitrina();cargarBajaron()}
cargarConteos();cargarDestacados();
if($('#gridTienda')){
  var qs0=new URLSearchParams(location.search),c0=qs0.get('cat'),q0=qs0.get('q');
  if(c0)S.cat=c0.slice(0,60);else if(q0){S.q=q0.slice(0,60).trim();$('#q').value=S.q}
  pintarChips();cargarCategorias();cargarTienda(true);
}
(function(){var id=new URLSearchParams(location.search).get('producto');if(id&&/^[0-9a-f-]{36}$/i.test(id))abrirProducto(id)})();
