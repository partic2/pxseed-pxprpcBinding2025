import {RpcExtendClient1,RpcExtendClientCallable,RpcExtendClientObject} from 'pxprpc/extend'

import { getRpcFunctionOn } from 'partic2/pxprpcBinding/utils';
import { getRpc4RuntimeBridgeJava0 } from 'partic2/pxprpcBinding/rpcregistry';
export class Invoker{
 RemoteName='AndroidHelper.Sysbase';
 rpc__client?:RpcExtendClient1;
 rpc__RemoteFuncs={} as {[k:string]:RpcExtendClientCallable|undefined|null};
 async useClient(client:RpcExtendClient1){
  this.rpc__client=client;
  this.rpc__RemoteFuncs={}
 }
 async ensureFunc(name:string,typedecl:string){
    return await getRpcFunctionOn(this.rpc__client!,this.RemoteName+'.'+name, typedecl);
 }
 async newBroadcastReceiver():Promise<RpcExtendClientObject>{
  let __v1=await this.ensureFunc('newBroadcastReceiver','->o');
  let __v2=await __v1!.call() as any;
  return __v2;
 }
 async getDefaultContext():Promise<RpcExtendClientObject>{
  let __v1=await this.ensureFunc('getDefaultContext','->o');
  let __v2=await __v1!.call() as any;
  return __v2;
 }
 async getServiceContext():Promise<RpcExtendClientObject>{
  let __v1=await this.ensureFunc('getServiceContext','->o');
  let __v2=await __v1!.call() as any;
  return __v2;
 }
 async registerBroadcastReceiver(receiver:RpcExtendClientObject,filter:string):Promise<void>{
  let __v1=await this.ensureFunc('registerBroadcastReceiver','os->');
  let __v2=await __v1!.call(receiver,filter);
 }
 async unregisterBroadcastReceiver(receiver:RpcExtendClientObject):Promise<void>{
  let __v1=await this.ensureFunc('unregisterBroadcastReceiver','o->');
  let __v2=await __v1!.call(receiver);
 }
 async registerPxprpcBroadcastReceiver(filter:string):Promise<RpcExtendClientCallable>{
    let __v1=await this.ensureFunc('registerPxprpcBroadcastReceiver','s->o');
    let __v2=await __v1!.call(filter) as RpcExtendClientObject;
    return (await __v2.asCallable()).typedecl('->b');
 }
 async registerServicePxprpcBroadcastReceiver(filter:string):Promise<RpcExtendClientCallable>{
    let __v1=await this.ensureFunc('registerServicePxprpcBroadcastReceiver','s->o');
    let __v2=await __v1!.call(filter) as RpcExtendClientObject;
    return (await __v2.asCallable()).typedecl('->b');
 }
 async getService(name:string):Promise<RpcExtendClientObject>{
  let __v1=await this.ensureFunc('getService','s->o');
  let __v2=await __v1!.call(name) as any;
  return __v2;
 }
 async newUUID(mostSigBits:BigInt,leastSigBits:BigInt):Promise<RpcExtendClientObject>{
  let __v1=await this.ensureFunc('newUUID','ll->o');
  let __v2=await __v1!.call(mostSigBits,leastSigBits) as any;
  return __v2;
 }
 async requestExit():Promise<void>{
  let __v1=await this.ensureFunc('requestExit','->');
  let __v2=await __v1!.call();
 }
 async deviceInfo():Promise<Uint8Array>{
  let __v1=await this.ensureFunc('deviceInfo','->b');
  let __v2=await __v1!.call() as any;
  return __v2;
 }
 async getMemoryInfo():Promise<[BigInt,BigInt,BigInt,boolean]>{
  let __v1=await this.ensureFunc('getMemoryInfo','->lllc');
  let __v2=await __v1!.call() as any;
  return __v2;
 }
 async getDataDir():Promise<string>{
  let __v1=await this.ensureFunc('getDataDir','->s');
  let __v2=await __v1!.call() as any;
  return __v2;
 }
 async getHostPackageName():Promise<string>{
  let __v1=await this.ensureFunc('getHostPackageName','->s');
  let __v2=await __v1!.call() as any;
  return __v2;
 }
 async dumpBundle(b:RpcExtendClientObject):Promise<Uint8Array>{
  let __v1=await this.ensureFunc('dumpBundle','o->b');
  let __v2=await __v1!.call(b) as any;
  return __v2;
 }
 async copyAssets(sourceDir:string,destinationDir:string):Promise<string>{
   let __v1=await this.ensureFunc('copyAssets','ss->s');
   let __v2=await __v1!.call(sourceDir,destinationDir) as any;
   return __v2;
 }
 async readApkAssetAsText(fileName:string):Promise<string>{
  let __v1=await this.ensureFunc('readApkAssetAsText','s->s');
  let __v2=await __v1!.call(fileName) as any;
  return __v2;
 }
 async close():Promise<void>{
  let __v1=await this.ensureFunc('close','->');
  let __v2=await __v1!.call();
 }
}
export let defaultInvoker:Invoker|null=null

export async function ensureDefaultInvoker(){
    if(defaultInvoker==null){
        defaultInvoker=new Invoker();
        defaultInvoker.useClient(await getRpc4RuntimeBridgeJava0());
    }
}