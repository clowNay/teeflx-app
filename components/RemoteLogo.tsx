import { Image, Platform } from 'react-native'
import { SvgCssUri } from 'react-native-svg/css'

function encoded(url: string): string {
  try {
    return encodeURI(decodeURI(url))
  } catch {
    return url // a stray % in the name
  }
}

/** A logo from a URL. Some clubs' logos are SVG files, which <Image> only shows on web. */
export function RemoteLogo({ url, size }: { url: string; size: number }) {
  // File names can hold Danish letters (…/ærø-golf-klub.svg); some come encoded already
  const uri = encoded(url)
  if (Platform.OS !== 'web' && /\.svg(\?|$)/i.test(uri)) {
    // The colours sit in a <style> block, which only the CSS version reads
    return <SvgCssUri uri={uri} width={size} height={size} onError={() => {}} />
  }
  return <Image source={{ uri }} style={{ width: size, height: size }} resizeMode="contain" />
}
