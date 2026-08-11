const $=id=>document.getElementById(id);
const params=new URLSearchParams(location.search);
const room=(params.get("room")||"").replace(/[^a-zA-Z0-9_-]/g,"_");

function status(t){if($("status"))$("status").textContent=t;}
function safeId(prefix){return prefix+"-"+room;}
function makePeer(id){return new Peer(id,{host:"0.peerjs.com",port:443,path:"/",secure:true});}

async function camera(){
 if(!room){status("❌ Link sesi tidak valid.");return;}
 const button=$("start"); button.disabled=true; status("Meminta izin kamera...");
 try{
   const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:"user"},audio:false});
   $("preview").srcObject=stream;
   const peer=makePeer(safeId("camera"));
   peer.on("open",()=>status("🟢 Kamera aktif. Menunggu monitor..."));
   peer.on("call",call=>{
     call.answer(stream);
     status("🟢 Kamera sedang ditampilkan.");
   });
   peer.on("error",e=>{console.error(e);status("❌ Koneksi gagal: "+e.type);});
   window.cameraPeer=peer; window.cameraStream=stream;
 }catch(e){
   console.error(e); status("❌ Izin kamera ditolak atau kamera tidak tersedia.");
   button.disabled=false;
 }
}

function monitor(){
 if(!room){status("❌ Buka monitor melalui halaman utama agar sesi dibuat.");return;}
 const cameraId=safeId("camera");
 const peer=new Peer("monitor-"+crypto.randomUUID(),{host:"0.peerjs.com",port:443,path:"/",secure:true});
 peer.on("open",()=>{
   status("🟡 Menunggu HP...");
   const call=peer.call(cameraId,new MediaStream());
   call.on("stream",s=>{
     $("remoteVideo").srcObject=s;
     $("waiting").style.display="none";
     status("🟢 Kamera terhubung");
   });
   call.on("error",()=>status("❌ Gagal menerima video."));
 });
 peer.on("error",e=>{console.error(e);status("🔴 HP belum terhubung.");});
 window.monitorPeer=peer;
}

function initMonitor(){
 const newRoom=room||crypto.randomUUID().replaceAll("-","").slice(0,10);
 const link=new URL("camera.html",location.href);
 link.searchParams.set("room",newRoom);
 $("shareLink").value=link.href;
 const msg=encodeURIComponent("Silakan buka link ini untuk membagikan kamera: "+link.href);
 $("wa").onclick=()=>window.open("https://wa.me/?text="+msg,"_blank");
 $("copy").onclick=async()=>{
   try{await navigator.clipboard.writeText(link.href);$("copy").textContent="✅ Tersalin";setTimeout(()=>$("copy").textContent="📋 Salin Link",1500);}
   catch(e){$("shareLink").select();document.execCommand("copy");}
 };
 $("full").onclick=()=>{const v=$("remoteVideo");if(v.requestFullscreen)v.requestFullscreen();};
 status("Sesi siap");
 // Hubungkan menggunakan room yang sama.
 const u=new URL(location.href);u.searchParams.set("room",newRoom);
 history.replaceState({}, "", u.href);
 setTimeout(monitor,200);
}

function init(){
 if($("start")) $("start").onclick=camera;
 if($("shareLink")) initMonitor();
}
document.addEventListener("DOMContentLoaded",init);
