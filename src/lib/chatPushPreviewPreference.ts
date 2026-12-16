import Constants from 'expo-constants';
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

const key=async(uid:string)=>'bizbize.notification-content-preview.v1.'+
  await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256,uid);
export const pushContentPreviewAvailable = Constants.expoConfig?.extra?.bizBizePushContentPreview === true;
export async function devicePushContentPreview(uid:string) {
  return await SecureStore.getItemAsync(await key(uid)) === '1';
}
export async function storeDevicePushContentPreview(uid:string,value:boolean) {
  const local=await key(uid);
  if (value) await SecureStore.setItemAsync(local,'1');
  else await SecureStore.deleteItemAsync(local);
}
