// Classification for our isolated, explicitly selected CPU-rendering test fixture only.
// This is diagnostic routing, not a security boundary for arbitrary or malicious pages.
const readPixels=/^\[\.WebGL-0x([0-9a-fA-F]+)\]GL Driver Message \(OpenGL, Performance, GL_CLOSE_PATH_NV, High\): GPU stall due to ReadPixels(?: \(this message will no longer repeat\))?$/;
export const MAX_VENDOR_WARNINGS=4;
export function vendorContext(text){return typeof text==='string'?readPixels.exec(text)?.[1]??null:null;}
export function expectedSoftwareWarning({softwareRequested,backend,message,classifiedCount=0}){
  if(softwareRequested!==true||backend?.verified!==true||backend.available!==true||typeof backend.renderer!=='string'||!backend.renderer.includes('SwiftShader'))return false;
  if(!Number.isSafeInteger(backend.generation)||backend.generation<0||message?.generation!==backend.generation)return false;
  if(typeof backend.documentURL!=='string'||!/^http:\/\//.test(backend.documentURL)||message.documentURL!==backend.documentURL)return false;
  if(message.type!=='warning'||message.argsCount!==0||!vendorContext(message.text))return false;
  if(message.location?.url!==backend.documentURL||message.location.lineNumber!==0||message.location.columnNumber!==0)return false;
  return Number.isInteger(classifiedCount)&&classifiedCount>=0&&classifiedCount<MAX_VENDOR_WARNINGS;
}

export const MAX_HISTORY_VENDOR_WARNINGS=8;
export function expectedCachedHistoryWarning({softwareRequested,origin,proof,message,classifiedCount=0}){
  if(!origin||!proof||proof.persisted!==true||proof.sameDocument!==true||proof.returns!==1)return false;
  if(origin.pageId!==message.pageId||proof.pageId!==origin.pageId||origin.contextId!==vendorContext(message.text))return false;
  if(typeof origin.documentID!=='string'||!origin.documentID||proof.documentID!==origin.documentID||origin.backend?.documentID!==origin.documentID||proof.backend?.documentID!==origin.documentID)return false;
  if(proof.documentURL!==origin.backend.documentURL||proof.backend.documentURL!==origin.backend.documentURL)return false;
  if(proof.backend.verified!==true||proof.backend.available!==true||typeof proof.backend.renderer!=='string'||!proof.backend.renderer.includes('SwiftShader'))return false;
  if(![origin.backend.documentURL,'about:blank'].includes(message.documentURL))return false;
  const source={...message,documentURL:origin.backend.documentURL,generation:origin.backend.generation};
  if(!expectedSoftwareWarning({softwareRequested,backend:origin.backend,message:source,classifiedCount:0}))return false;
  return Number.isInteger(classifiedCount)&&classifiedCount>=0&&classifiedCount<MAX_HISTORY_VENDOR_WARNINGS;
}
