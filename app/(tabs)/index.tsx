import { useEffect, useState } from 'react'
import { View, ScrollView, Pressable, RefreshControl } from 'react-native'
import { Text } from '@/components/Text'
import { BuyCard } from '@/components/BuyCard'
import { WalletUse } from '@/components/WalletUse'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useAuth } from '@/context/AuthContext'
import { api } from '@/lib/api'
import type { Achievement, RoundLedger, WalletSplit } from '@/lib/types'
import { currentPass, hasCard, cardName, statusLabel, formatDay, formatRounds } from '@/lib/cards'
import { FLX, TAB_EDGES } from '@/lib/theme'
import { openGolferWeb } from '@/lib/web'

const ACHIEVEMENT_LABELS: Record<string, string> = {
  CLUB_EXPLORER:      'Club Explorer',
  SOCIAL_GOLFER:      'Social Golfer',
  EARLY_BIRD:         'Early Bird',
  GLOBETROTTER:       'Globetrotter',
  REFERRED_BY_FRIEND: 'Referred by Friend',
}

export default function HomeScreen() {
  const { player } = useAuth()
  return hasCard(player?.playerSeasonPasses) ? <CardHome /> : <BuyCard />
}

function CardHome() {
  const { player, refresh: refreshAuth } = useAuth()
  const router = useRouter()

  const [achievements, setAchievements] = useState<Achievement[]>([])
  const [wallet, setWallet] = useState<WalletSplit | null>(null)
  const [ledger, setLedger] = useState<RoundLedger | null>(null)
  const [refreshing, setRefreshing] = useState(false)

  async function loadAchievements() {
    if (!player?.id) return
    try {
      const data = await api.get<{ achievements: Achievement[]; wallet?: WalletSplit }>(`/v2/achievements/players/${player.id}`)
      setAchievements(data.achievements ?? [])
      setWallet(data.wallet ?? null)
    } catch {}
  }

  // Rounds on the card for the season on sale: allowance, played, booked, left
  async function loadLedger() {
    if (!player?.lifetimeId) return
    try {
      setLedger(await api.get<RoundLedger | null>(`/v2/players/account/${player.lifetimeId}/round-ledger`))
    } catch {
      setLedger(null)
    }
  }

  async function onRefresh() {
    setRefreshing(true)
    await Promise.all([refreshAuth(), loadAchievements(), loadLedger()])
    setRefreshing(false)
  }

  useEffect(() => { loadAchievements() }, [player?.id])
  useEffect(() => { loadLedger() }, [player?.lifetimeId])

  const pass = currentPass(player?.playerSeasonPasses)
  const isActive = pass?.status === 'ACTIVE'
  // The ledger belongs to the card for the season on sale, which may not be the card shown
  const passLedger = ledger && pass && ledger.cardId === pass.id ? ledger : null
  const unlimited = pass ? (passLedger ? passLedger.unlimited : pass.roundsIncluded === null) : false
  const notStarted = !!pass?.seasonPass.season && new Date(pass.seasonPass.season.playStartsAt) > new Date()
  // Upgrades and extra rounds happen on golfer web (no payments in the app)
  const canChange = !!pass && !unlimited && (pass.status === 'ACTIVE' || pass.status === 'UPCOMING')
  const needsRounds = !!passLedger && (passLedger.exhausted || passLedger.overBooked > 0)
  const extraRoundText = passLedger?.extraRoundPrice ? `${Math.round(parseFloat(passLedger.extraRoundPrice.value))} kr.` : null
  // A round card (FLX-3/5/10) tops up with packs or single rounds, and upgrades to FLX-PLUS
  const roundCard = !!pass?.seasonPass.roundPack
  const canBuyRounds = roundCard ? (passLedger?.roundOptions?.length ?? 0) > 0 : !!extraRoundText
  const buyRoundsLabel = roundCard ? 'Køb flere runder' : `Ekstra runde · ${extraRoundText}`
  const changeLabel = roundCard ? 'Opgrader til PLUS' : notStarted ? 'Skift kort' : 'Opgrader kort'
  const firstName = player?.name?.split(' ')[0] ?? 'Golfer'
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'God morgen' : hour < 18 ? 'Goddag' : 'God aften'
  const walletAmount = player?.walletBalance ? parseFloat(player.walletBalance.value) : 0
  const unlocked = achievements.filter(a => a.unlockedAt)
  const nextUp = achievements.find(a => !a.unlockedAt)

  return (
    <SafeAreaView edges={TAB_EDGES} style={{ flex: 1, backgroundColor: FLX.green }}>
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 24 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={FLX.gold} />}
      >
        {/* Greeting */}
        <View style={{ marginBottom: 24 }}>
          <Text style={{ color: FLX.mistDim, fontSize: 14 }}>{greeting}</Text>
          <Text style={{ color: '#fff', fontSize: 24, fontWeight: 'bold' }}>{firstName} 👋</Text>
        </View>

        {/* Season pass card */}
        <View style={{
          borderRadius: 16,
          overflow: 'hidden',
          marginBottom: 20,
          backgroundColor: FLX.green,
          borderWidth: 1,
          borderColor: isActive ? FLX.gold : FLX.line,
          padding: 20,
        }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
            <View>
              <Text style={{ color: FLX.mistDim, fontSize: 11, letterSpacing: 2, textTransform: 'uppercase' }}>Sæsonkort</Text>
              <Text style={{ color: '#fff', fontSize: 18, fontWeight: 'bold', marginTop: 4 }}>
                {pass ? cardName(pass) : 'Intet sæsonkort'}
              </Text>
            </View>
            <View style={{
              backgroundColor: isActive ? FLX.gold : FLX.line,
              paddingHorizontal: 10,
              paddingVertical: 4,
              borderRadius: 20,
            }}>
              <Text style={{ color: isActive ? FLX.green : FLX.mist, fontSize: 11, fontWeight: 'bold' }}>
                {statusLabel(pass?.status).toUpperCase()}
              </Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <View>
              <Text style={{ color: FLX.mistDim, fontSize: 11 }}>Spiller</Text>
              <Text style={{ color: '#fff', fontWeight: '600', marginTop: 2 }}>{player?.name ?? '—'}</Text>
            </View>
            {pass?.seasonPass.season && (
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={{ color: FLX.mistDim, fontSize: 11 }}>Sæson</Text>
                <Text style={{ color: '#fff', fontWeight: '600', marginTop: 2 }}>{pass.seasonPass.season.year}</Text>
              </View>
            )}
          </View>
        </View>

        {/* Rounds on the card */}
        {pass && (
          <View style={{ backgroundColor: FLX.card, borderWidth: 1, borderColor: FLX.line, borderRadius: 16, padding: 20, marginBottom: 20 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <Text style={{ color: FLX.mistDim, fontSize: 11, letterSpacing: 2, textTransform: 'uppercase' }}>Runder</Text>
              <Ionicons name="golf-outline" size={18} color={FLX.gold} />
            </View>
            {unlimited ? (
              <>
                <Text style={{ color: '#fff', fontSize: 24, fontWeight: 'bold' }}>Ubegrænset runder</Text>
                <Text style={{ color: FLX.mistDim, fontSize: 12, marginTop: 4 }}>
                  {notStarted ? `Fra ${formatDay(pass.seasonPass.season?.playStartsAt)}` : 'Book i GolfBox på alle vores samarbejdsklubber'}
                </Text>
                {/* FLX-PLUS: how close the golfer is to the limit at each club */}
                {!!passLedger?.clubRoundLimit && (
                  <View style={{ marginTop: 12, gap: 6 }}>
                    <Text style={{ color: FLX.mist, fontSize: 13, fontWeight: '600' }}>Maks. {passLedger.clubRoundLimit} runder pr. klub</Text>
                    {passLedger.clubRounds?.map(row => (
                      <View key={row.club} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
                        <Text numberOfLines={1} style={{ color: FLX.mistDim, fontSize: 12, flexShrink: 1 }}>{row.club}</Text>
                        <Text style={{ color: row.booked >= passLedger.clubRoundLimit! ? FLX.warning : FLX.mist, fontSize: 12, fontWeight: '600' }}>{row.booked} af {passLedger.clubRoundLimit}</Text>
                      </View>
                    ))}
                  </View>
                )}
              </>
            ) : passLedger && passLedger.allowance !== null ? (
              <>
                <Text style={{ color: '#fff', fontSize: 32, fontWeight: 'bold' }}>
                  {passLedger.remaining ?? 0}
                  <Text style={{ color: FLX.mistDim, fontSize: 18 }}> af {passLedger.allowance} tilbage</Text>
                </Text>
                {/* Played rounds, then booked ones in a lighter green */}
                <View style={{ height: 6, borderRadius: 3, backgroundColor: FLX.line, marginTop: 12, overflow: 'hidden', flexDirection: 'row' }}>
                  <View style={{ height: 6, backgroundColor: passLedger.exhausted ? FLX.warning : FLX.gold, width: `${Math.min(100, (passLedger.played / Math.max(1, passLedger.allowance)) * 100)}%` }} />
                  <View style={{ height: 6, backgroundColor: FLX.goldDim, width: `${Math.max(0, Math.min(100 - (passLedger.played / Math.max(1, passLedger.allowance)) * 100, (passLedger.upcoming / Math.max(1, passLedger.allowance)) * 100))}%` }} />
                </View>
                <Text style={{ color: FLX.mistDim, fontSize: 12, marginTop: 8 }}>
                  {notStarted
                    ? `Dine runder kan bruges fra ${formatDay(pass.seasonPass.season?.playStartsAt)}`
                    : `${formatRounds(passLedger.played)} spillet · ${formatRounds(passLedger.upcoming)} booket`}
                </Text>
                {passLedger.overBooked > 0 && (
                  <Text style={{ color: FLX.warning, fontSize: 12, marginTop: 8 }}>
                    Du har booket {formatRounds(passLedger.overBooked)} mere, end du har tilbage. De koster almindelig greenfee.
                  </Text>
                )}
                {passLedger.exhausted && passLedger.overBooked === 0 && (
                  <Text style={{ color: FLX.warning, fontSize: 12, marginTop: 8 }}>
                    {roundCard
                      ? 'Dine runder er brugt. Næste runde koster almindelig greenfee, medmindre du køber flere runder eller opgraderer til FLX-PLUS.'
                      : 'Dine runder er brugt. Næste runde koster almindelig greenfee, medmindre du køber en ekstra runde eller opgraderer.'}
                  </Text>
                )}
                {(canBuyRounds || canChange) && (
                  <View style={{ flexDirection: 'row', gap: 8, marginTop: 16 }}>
                    {canBuyRounds && (
                      <Pressable
                        onPress={() => openGolferWeb('/account?vis=ekstra-runde')}
                        style={{ flex: 1, backgroundColor: needsRounds ? FLX.gold : 'transparent', borderWidth: 1, borderColor: FLX.gold, borderRadius: 999, paddingVertical: 11, alignItems: 'center' }}
                      >
                        <Text style={{ color: needsRounds ? FLX.green : FLX.gold, fontWeight: 'bold', fontSize: 13 }}>{buyRoundsLabel}</Text>
                      </Pressable>
                    )}
                    {canChange && (
                      <Pressable
                        onPress={() => openGolferWeb('/account?vis=opgrader')}
                        style={{ flex: 1, borderWidth: 1, borderColor: FLX.gold, borderRadius: 999, paddingVertical: 11, alignItems: 'center' }}
                      >
                        <Text style={{ color: FLX.gold, fontWeight: 'bold', fontSize: 13 }}>{changeLabel}</Text>
                      </Pressable>
                    )}
                  </View>
                )}
              </>
            ) : (
              <Text style={{ color: FLX.mistDim, fontSize: 13 }}>Runderne vises, når dit kort er betalt.</Text>
            )}
          </View>
        )}

        {/* Show card CTA */}
        <View style={{ marginBottom: 20 }}>
          <Pressable
            onPress={() => router.push('/(tabs)/card')}
            style={{ backgroundColor: FLX.gold, borderRadius: 999, paddingVertical: 16, alignItems: 'center' }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              <Ionicons name="qr-code-outline" size={20} color={FLX.green} />
              <Text style={{ color: FLX.green, fontWeight: 'bold', fontSize: 16 }}>Vis medlemskort</Text>
            </View>
          </Pressable>
        </View>

        {/* Wallet */}
        <View style={{ backgroundColor: FLX.card, borderWidth: 1, borderColor: FLX.line, borderRadius: 16, padding: 20, marginBottom: 20 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <Text style={{ color: FLX.mistDim, fontSize: 11, letterSpacing: 2, textTransform: 'uppercase' }}>Wallet</Text>
            <Ionicons name="wallet-outline" size={18} color={FLX.gold} />
          </View>
          <Text style={{ color: '#fff', fontSize: 32, fontWeight: 'bold' }}>
            {walletAmount.toLocaleString('da-DK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            <Text style={{ color: FLX.mistDim, fontSize: 18 }}> DKK</Text>
          </Text>
          <WalletUse wallet={wallet} />
        </View>

        {/* Achievement strip */}
        {achievements.length > 0 && (
          <Pressable
            onPress={() => router.push('/(tabs)/achievements')}
            style={{ backgroundColor: FLX.card, borderWidth: 1, borderColor: FLX.line, borderRadius: 16, padding: 20, marginBottom: 20 }}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <Text style={{ color: '#fff', fontWeight: '600', marginTop: 2 }}>Præstationer</Text>
              <Text style={{ color: FLX.gold, fontSize: 12, fontWeight: '600' }}>
                {unlocked.length}/{achievements.length} låst op
              </Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 4 }}>
              {achievements.map(a => (
                <View
                  key={a.slug}
                  style={{
                    flex: 1,
                    height: 6,
                    borderRadius: 3,
                    backgroundColor: a.unlockedAt ? FLX.gold : FLX.line,
                  }}
                />
              ))}
            </View>
            {nextUp && (
              <Text style={{ color: FLX.mistDim, fontSize: 12, marginTop: 10 }}>
                Næste: {ACHIEVEMENT_LABELS[nextUp.slug] ?? nextUp.slug} · {nextUp.progress}/{nextUp.goal}
              </Text>
            )}
          </Pressable>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}
