export interface Player {
  id: string
  name: string | null
  email: string | null
  lifetimeId: string | null
  unionId: string | null
  birthyear: number | null
  status: string
  referralCode: string | null
  dguAccessToken: string | null
  club: Club | null
  playerSeasonPasses: PlayerSeasonPass[]
  walletBalance?: { value: string; currency: string } | null
}

export interface Club {
  id: string
  name: string
  originalId: string
  golfboxId: string | null
}

// A golfer's card, as /oauth/me returns it (the season sits on the season pass)
export interface PlayerSeasonPass {
  id: string
  status: string
  // Rounds for this card (null = unlimited)
  roundsIncluded: number | null
  seasonPass: SeasonPass
}

export interface SeasonPass {
  id: string
  name: string
  title: string | null
  // Rounds for a full season (null = unlimited)
  roundsIncluded: number | null
  // A round card (FLX-3/5/10): paid once, more rounds go onto it, can be upgraded to FLX-PLUS
  roundPack?: boolean | null
  season: Season | null
}

export interface Season {
  id: string
  year: number
  playStartsAt: string
  playEndsAt: string
}

// GET /v2/players/account/:lifetimeId/round-ledger: the rounds on the card for the season on sale
export interface RoundLedger {
  seasonYear: number
  cardId: string
  // Rounds the card allows (included + extra), null = unlimited
  allowance: number | null
  played: number
  upcoming: number
  remaining: number | null
  // Upcoming bookings beyond what is left; GolfBox charges normal greenfee for these
  overBooked: number
  exhausted: boolean
  unlimited: boolean
  // FLX-PLUS: most rounds at one samarbejdsklub (null = no limit), and the rounds booked and played at each
  clubRoundLimit?: number | null
  clubRounds?: { club: string; booked: number }[]
  extraRoundPrice: { value: string; currency: string } | null
  // What more rounds can be bought with now: one round, and on a round card the packs
  roundOptions?: { seasonPassId: string | null; name: string; rounds: number; price: { value: string; currency: string } }[]
}

export interface Achievement {
  slug: string
  unlockedAt: string | null
  progress: number
  goal: number
  walletCreditAmount?: number | null
  /** What it gave, or gives when reached, in kroner */
  rewardValue?: string
  /** "+100 kr." or "5 % af kortets pris" */
  rewardText?: string
}

export interface WalletTransaction {
  id: string
  type: string
  amount: { value: string; currency: string }
  description: string | null
  // The referral a reward was for
  referralId?: string | null
  createdAt: string
}

// The wallet split for the season on sale (GET /v2/achievements/players/:id)
export interface WalletSplit {
  seasonYear: number
  // Can be used on a card for seasonYear
  spendable: { value: string; currency: string }
  // Earned too late for it; can be used on cards from lockedUntilSeason
  locked: { value: string; currency: string }
  lockedUntilSeason: number
}

export interface ReferralStats {
  code: string
  invitedCount: number
  paidCount: number
  totalEarned: number
}

// A friend this golfer invited: CONFIRMED once the friend has paid
export interface ReferralMade {
  id: string
  status: 'PENDING' | 'CONFIRMED' | 'CAPPED'
}
