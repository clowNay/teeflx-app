import { View } from 'react-native'
import { Text } from '@/components/Text'
import type { WalletSplit } from '@/lib/types'
import { FLX } from '@/lib/theme'

const kr = (amount: { value: string }) => `${parseFloat(amount.value).toLocaleString('da-DK', { maximumFractionDigits: 2 })} kr.`

function Line({ amount, year }: { amount: { value: string }; year: number }) {
  return (
    <Text style={{ color: FLX.mistDim, fontSize: 12, marginTop: 4 }}>
      <Text style={{ color: '#fff', fontWeight: '600' }}>{kr(amount)}</Text> kan bruges på et kort til sæson {year}
    </Text>
  )
}

/** What the wallet can be used for: credit earned after the last season is for the season after the one on sale. */
export function WalletUse({ wallet }: { wallet: WalletSplit | null }) {
  if (!wallet || !(parseFloat(wallet.locked.value) > 0)) {
    return <Text style={{ color: FLX.mistDim, fontSize: 12, marginTop: 4 }}>Bruges som rabat ved næste sæsonkort</Text>
  }
  return (
    <View>
      {parseFloat(wallet.spendable.value) > 0 && <Line amount={wallet.spendable} year={wallet.seasonYear} />}
      <Line amount={wallet.locked} year={wallet.lockedUntilSeason} />
    </View>
  )
}
