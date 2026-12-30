import { useAuth } from '@/context/AuthContext'
import { api } from '@/lib/api'
import { openGolferWeb } from '@/lib/web'
import { Ionicons } from '@expo/vector-icons'
import { useEffect, useState } from 'react'
import { Image, Pressable, RefreshControl, ScrollView, View } from 'react-native'
import { Text } from '@/components/Text'
import { SafeAreaView } from 'react-native-safe-area-context'
import { FLX, TAB_EDGES } from '@/lib/theme'

// GET /v2/seasons/:year/cards: the cards on sale, priced as on teeflx.com
interface RoundCard {
  id: string
  name: string
  price: number
  roundsIncluded: number
}

interface UnlimitedCard {
  id: string
  name: string
  monthly: number
  payments: number
  upFrontPrice: number | null
  purchasableMonths: number[]
  // FLX-PLUS: most rounds at one samarbejdsklub
  clubRoundLimit?: number | null
}

interface CardsResponse {
  year: number
  cards: UnlimitedCard[]
  packs: RoundCard[]
}

function formatPrice(value: number): string {
  return value.toLocaleString('da-DK', { minimumFractionDigits: 0, maximumFractionDigits: 2 })
}

const PERKS = [
  { icon: 'golf-outline' as const,          label: 'Spil på alle samarbejdsklubber' },
  { icon: 'qr-code-outline' as const,       label: 'Digitalt medlemskort med QR-kode' },
  { icon: 'wallet-outline' as const,        label: 'Tjen wallet-kredit via præstationer' },
  { icon: 'people-outline' as const,        label: 'Henvis venner og tjen 100 kr. pr. ven' },
]
// ─────────────────────────────────────────────────────────────────────────────

function CardRow({ name, detail, price, unit, note, highlight }: {
  name: string
  detail: string
  price: string
  unit: string
  note?: string
  highlight?: boolean
}) {
  return (
    <View style={{
      backgroundColor: highlight ? FLX.goldTint : FLX.card,
      borderRadius: 16,
      padding: 16,
      borderWidth: 1,
      borderColor: highlight ? FLX.gold : FLX.line,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    }}>
      <View style={{ flex: 1 }}>
        <Text style={{ color: '#fff', fontSize: 16, fontWeight: 'bold' }}>{name}</Text>
        <Text style={{ color: FLX.mistDim, fontSize: 12, marginTop: 2 }}>{detail}</Text>
        {note && <Text style={{ color: FLX.gold, fontSize: 11, marginTop: 6 }}>{note}</Text>}
      </View>
      {price !== '' && <Text style={{ color: '#fff', fontSize: 20, fontWeight: 'bold' }}>
        {price}
        <Text style={{ color: FLX.mistDim, fontSize: 12, fontWeight: 'normal' }}> {unit}</Text>
      </Text>}
    </View>
  )
}

/** Home for a golfer without a card: what they get, and the cards on sale. */
export function BuyCard() {
  const { player, refresh } = useAuth()
  const [refreshing, setRefreshing] = useState(false)
  const [cardsData, setCardsData] = useState<CardsResponse | null>(null)
  const packs = cardsData?.packs ?? []
  const unlimited = cardsData?.cards.find(card => card.name === 'FLX-PLUS') ?? cardsData?.cards[0] ?? null
  const unlimitedRounds = unlimited?.clubRoundLimit ? `Ubegrænset runder, maks. ${unlimited.clubRoundLimit} pr. klub` : 'Ubegrænset runder'
  // FLX-PLUS is sold directly until 31 March; in the season only by upgrading a round card
  const unlimitedOnSale = !!unlimited && unlimited.purchasableMonths.includes(new Date().getMonth())
  // The middle round card, as on teeflx.com
  const recommendedId = packs.length === 3 ? packs[1].id : null

  const firstName = player?.name?.split(' ')[0] ?? 'Golfer'

  useEffect(() => {
    const unionId = player?.unionId
    const query = unionId ? `?unionId=${encodeURIComponent(unionId)}` : ''
    api.get<{ seasonYear: number }>(`/v2/seasons/current${query}`)
      .then(({ seasonYear }) => api.get<CardsResponse>(`/v2/seasons/${seasonYear}/cards`))
      .then(data => setCardsData(data))
      .catch(() => {})
  }, [player?.unionId])

  // Checkout on golfer web, logged in through the handoff (lib/web.ts)
  async function handleSignup() {
    await openGolferWeb('/checkout')
    // Back from the checkout: a card bought there shows at once
    await refresh()
  }

  async function onRefresh() {
    setRefreshing(true)
    await refresh()
    setRefreshing(false)
  }

  return (
    <SafeAreaView edges={TAB_EDGES} style={{ flex: 1, backgroundColor: FLX.green }}>
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 32, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={FLX.gold} />}
      >
        {/* Header */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 28 }}>
          <Image
            source={require('@/assets/images/icon.png')}
            style={{ width: 48, height: 48, borderRadius: 12 }}
          />
          <View>
            <Text style={{ color: FLX.mistDim, fontSize: 13 }}>Velkommen til TEEFLX</Text>
            <Text style={{ color: '#fff', fontSize: 22, fontWeight: 'bold' }}>Hej, {firstName}! 👋</Text>
          </View>
        </View>

        {/* Missing pass banner */}
        <View style={{
          backgroundColor: FLX.card,
          borderRadius: 16,
          padding: 18,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 14,
          marginBottom: 28,
          borderWidth: 1,
          borderColor: FLX.line,
        }}>
          <View style={{
            width: 44, height: 44, borderRadius: 12,
            backgroundColor: FLX.line,
            alignItems: 'center', justifyContent: 'center',
            flexShrink: 0,
          }}>
            <Ionicons name="lock-closed-outline" size={22} color="#f59e0b" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: '#fff', fontWeight: '600', fontSize: 15, marginBottom: 2 }}>
              Intet aktivt sæsonkort
            </Text>
            <Text style={{ color: FLX.mistDim, fontSize: 13, lineHeight: 18 }}>
              Køb et rundekort eller {unlimited?.name ?? 'FLX-PLUS'} for at spille i samarbejdsklubberne.
            </Text>
          </View>
        </View>

        {/* What you get */}
        <Text style={{ color: FLX.mistDim, fontSize: 11, letterSpacing: 2, textTransform: 'uppercase', marginBottom: 14 }}>
          Hvad du får
        </Text>
        <View style={{ backgroundColor: FLX.card, borderRadius: 16, padding: 18, marginBottom: 28, gap: 14 }}>
          {PERKS.map((perk, i) => (
            <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{
                width: 36, height: 36, borderRadius: 10,
                backgroundColor: FLX.goldTint,
                alignItems: 'center', justifyContent: 'center',
                flexShrink: 0,
              }}>
                <Ionicons name={perk.icon} size={18} color={FLX.gold} />
              </View>
              <Text style={{ color: FLX.mist, fontSize: 14, flex: 1 }}>{perk.label}</Text>
            </View>
          ))}
        </View>

        {/* Plans */}
        {packs.length > 0 && (
          <>
            <Text style={{ color: FLX.mistDim, fontSize: 11, letterSpacing: 2, textTransform: 'uppercase', marginBottom: 6 }}>
              Kortene
            </Text>
            <Text style={{ color: FLX.mistDim, fontSize: 13, lineHeight: 18, marginBottom: 14 }}>
              Rundekortene betales én gang, uden binding. Mangler du runder, køber du flere på samme kort.
            </Text>
            <View style={{ gap: 10, marginBottom: 28 }}>
              {packs.map(pack => (
                <CardRow
                  key={pack.id}
                  name={pack.name}
                  detail={`${pack.roundsIncluded} runder inkluderet`}
                  price={formatPrice(pack.price)}
                  unit="kr."
                  note={pack.id === recommendedId ? 'Anbefalet' : undefined}
                  highlight={pack.id === recommendedId}
                />
              ))}
              {unlimited && (unlimitedOnSale ? (
                <CardRow
                  name={unlimited.name}
                  detail={`${unlimitedRounds} · ${unlimited.payments} betalinger${unlimited.upFrontPrice ? ` eller ${formatPrice(unlimited.upFrontPrice)} kr. på én gang` : ''}`}
                  price={formatPrice(unlimited.monthly)}
                  unit="kr./md"
                />
              ) : (
                <CardRow
                  name={unlimited.name}
                  detail={unlimitedRounds}
                  price=""
                  unit=""
                  note="Køb et rundekort, og opgrader, når du vil. Det, du har betalt, trækkes fra."
                />
              ))}
            </View>
          </>
        )}

        {/* CTA */}
        <Pressable
          onPress={handleSignup}
          className="bg-flx-gold rounded-full py-4 flex-row items-center justify-center gap-2 mb-3 active:opacity-75"
        >
          <Text className="text-flx-green font-bold text-base">
            Køb dit kort på teeflx.com
          </Text>
          <Ionicons name="open-outline" size={20} color={FLX.green} />
        </Pressable>

        <Text className="text-flx-mist-dim text-xs text-center">
          Har du lige købt? Træk ned for at hente dit kort.
        </Text>
      </ScrollView>
    </SafeAreaView>
  )
}
