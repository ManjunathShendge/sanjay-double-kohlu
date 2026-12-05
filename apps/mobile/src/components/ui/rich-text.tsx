import { Image } from 'expo-image';
import { Linking, Text, View } from 'react-native';
import { theme } from '@/theme/tokens';
import { env } from '@/config/env';
import type { RichBlock } from '@/lib/api/types';
import { s } from './shop';

export function sanityImage(ref?:string) {
  if(!ref||!env.sanity)return undefined;
  const match=ref.match(/^image-([a-zA-Z0-9]+)-(\d+x\d+)-(\w+)$/);
  return match?`https://cdn.sanity.io/images/${env.sanity.projectId}/${env.sanity.dataset}/${match[1]}-${match[2]}.${match[3]}?w=1000&auto=format`:undefined;
}
export function RichText({blocks}:{blocks?:RichBlock[]|null}) {
  if(!blocks?.length)return null;
  return <View style={{gap:16}}>{blocks.map((block,i)=>{
    if(block._type==='image'){const uri=sanityImage(block.asset?._ref);return uri?<Image key={block._key??i} source={uri} accessibilityLabel={block.alt??'Article image'} contentFit="cover" style={{width:'100%',aspectRatio:1.5,borderRadius:18}}/>:null;}
    return <Text key={block._key??i} style={block.style?.startsWith('h')?s.heading:s.text}>{block.listItem?'• ':''}{block.children?.map((span,j)=>{
      const href=block.markDefs?.find(mark=>span.marks?.includes(mark._key)&&mark._type==='link')?.href;
      const valid=href&&/^https?:\/\//.test(href);
      return <Text key={j} style={[span.marks?.includes('strong')&&{fontFamily:theme.font.semibold},span.marks?.includes('em')&&{fontStyle:'italic'},valid&&s.link]} onPress={valid?()=>{void Linking.openURL(href).catch(()=>{});}:undefined}>{span.text}</Text>;
    })}</Text>;
  })}</View>;
}
