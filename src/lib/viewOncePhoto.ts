import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo-modules-core';
import { encode } from 'base64-arraybuffer';
import { services } from './firebase';
import { VIEW_ONCE_SECONDS, type ViewOnceSeconds } from './viewOncePresentation';
import { validPrivatePhoto, type PrivatePhoto } from './privatePhoto';

type OnceNative={
  supportsOncePhoto(origin:string):boolean;
  sendTimedOncePhoto(origin:string,token:string,pairId:string,messageId:string,jpeg:string,seconds:ViewOnceSeconds):Promise<void>;
  openOncePhoto(origin:string,token:string,pairId:string,messageId:string,attempt:string):Promise<void>;
  cancelOncePhoto(attempt:string):void;
};
const native=requireOptionalNativeModule<OnceNative>('BizPhotoEditor');
const origin=process.env.EXPO_PUBLIC_BIZBIZE_VIEW_ONCE_ORIGIN??'';
export function oncePhotoAvailable(){
  return Platform.OS==='ios' && process.env.EXPO_PUBLIC_BIZBIZE_VIEW_ONCE==='1' &&
    /^https:\/\/[a-z0-9.-]+$/.test(origin) && typeof native?.sendTimedOncePhoto==='function' && native?.supportsOncePhoto?.(origin)===true;
}
async function access(viewer:string,pairId:string,messageId:string){
  if(!oncePhotoAvailable()||!/^[A-F0-9]{12}$/.test(pairId)||!/^[-_a-zA-Z0-9]{1,100}$/.test(messageId))throw Error('Unavailable');
  const auth=services().auth, user=auth.currentUser;
  if(!user||user.uid!==viewer||!user.emailVerified)throw Error('Unavailable');
  const token=await user.getIdToken();
  if(auth.currentUser?.uid!==viewer)throw Error('Unavailable');
  return token;
}
export async function sendOncePhoto(viewer:string,pairId:string,messageId:string,photo:PrivatePhoto,seconds:ViewOnceSeconds){
  if(!VIEW_ONCE_SECONDS.includes(seconds)||!validPrivatePhoto(photo))throw Error('Invalid photo');
  const token=await access(viewer,pairId,messageId);
  await native!.sendTimedOncePhoto(origin,token,pairId,messageId,encode(Uint8Array.from(photo.bytes).buffer),seconds);
}
export async function openOncePhoto(viewer:string,pairId:string,messageId:string,attempt:string,stillOpen:()=>boolean) {
  const token=await access(viewer,pairId,messageId);
  if(!stillOpen())throw Error('Unavailable');
  await native!.openOncePhoto(origin,token,pairId,messageId,attempt);
}
export function cancelOncePhoto(attempt:string) { native?.cancelOncePhoto?.(attempt); }
