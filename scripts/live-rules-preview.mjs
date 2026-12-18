const boundary = '    // No queue body, no broad reads, and no attachment/document content except\n';
const closing = '    match /{document=**} { allow read, write: if false; }';
const exactGet = '      allow get: if pilotRelay() && eligibleReleasePreview(pid, mid, resource.data);';

// Keep the digest-verified live relay tail exactly as received; append only the
// already-reviewed, admin-gated preview fragment from the checked-in candidate.
export function includePushPreview(liveRelayTail,candidateSource) {
  const parts=candidateSource.split(boundary);
  if(parts.length!==2 || parts[1].split(closing).length!==2)
    throw new Error('Cannot identify the single reviewed notification-preview rule.');
  const block=(boundary+parts[1].split(closing)[0]).trimEnd()+'\n\n';
  if(block.split(exactGet).length!==2 || block.includes('allow list') ||
     !block.includes("get('contentPreviewEnabled', false) == true"))
    throw new Error('Unexpected notification-preview rule shape; review and reconcile.');
  const current=liveRelayTail.split(boundary);
  if(current.length===2 && (boundary+current[1]).trimEnd()===block.trimEnd())return liveRelayTail;
  if(current.length!==1 || liveRelayTail.includes('eligibleReleasePreview('))
    throw new Error('Existing live preview rules differ from candidate; review and reconcile.');
  return liveRelayTail.trimEnd()+'\n\n'+block;
}
