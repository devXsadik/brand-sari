import Image, { type ImageProps } from 'next/image';
import { isVectorMedia } from '@/lib/utils';

/** next/image that skips optimisation for generated vector media. */
export function Media(props: ImageProps) {
  const src = typeof props.src === 'string' ? props.src : '';
  return <Image {...props} unoptimized={props.unoptimized ?? isVectorMedia(src)} alt={props.alt} />;
}
