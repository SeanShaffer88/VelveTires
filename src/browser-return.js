// Decide only the visible surface after an actual cached-page restoration.
export function browserReturnPlan({persisted,visible,mode,modalOpen=false,graphicsAvailable=true}){
  if(!persisted)return {action:'ignore'};
  if(!visible)return {action:'defer'};
  const restoredMode=mode==='ready'?'ready':'paused';
  if(!graphicsAvailable)return {action:'error',mode:restoredMode};
  return {action:'restore',mode:restoredMode,showResume:restoredMode==='paused'&&!modalOpen,focus:modalOpen?null:restoredMode==='ready'?'begin':'resume'};
}
