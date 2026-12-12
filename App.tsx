import { useState, useEffect, useRef, useMemo } from 'react';
import {
  View,
  Text,
  Pressable,
  FlatList,
  ScrollView,
  StyleSheet,
  StatusBar,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Image,
  Animated,
  AppState,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ---------- RENK SABİTLERİ ----------
// ---------- TEMA (KOYU / AÇIK) ----------
type ThemeMode = 'dark' | 'light';
const DARK_C = {
  bg: '#0B1120', card: '#111827', line: '#1F2937', text: '#F8FAFC',
  dim: '#94A3B8', accent: '#38BDF8', warn: '#F87171', red: '#EF4444',
  pitch: '#132A24', good: '#22C55E', sec: '#F59E0B',
  activeBg: '#172554', currentBg: '#132238', chipBg: 'rgba(255,255,255,0.06)',
};
const LIGHT_C: typeof DARK_C = {
  bg: '#F1F5F9', card: '#FFFFFF', line: '#D9E2EC', text: '#0F172A',
  dim: '#5B6B80', accent: '#0EA5E9', warn: '#DC2626', red: '#DC2626',
  pitch: '#DCF5E7', good: '#16A34A', sec: '#D97706',
  activeBg: '#E0F2FE', currentBg: '#DCFCE7', chipBg: 'rgba(15,23,42,0.05)',
};
const C = { ...DARK_C };
let CURRENT_THEME: ThemeMode = 'dark';
const THEME_STORAGE_KEY = 'futbol-menajer-theme-v1';
function applyTheme(mode: ThemeMode) {
  CURRENT_THEME = mode;
  Object.assign(C, mode === 'light' ? LIGHT_C : DARK_C);
  Object.assign(s, makeStyles());
  try {
    StatusBar.setBarStyle(mode === 'light' ? 'dark-content' : 'light-content');
    if (Platform.OS === 'android') StatusBar.setBackgroundColor(C.bg);
  } catch (e) {}
}

// ---------- OYUN LOGOSU (GitHub: assets/ftl-logo.png) ----------
const FTL_LOGO = require('./assets/ftl-logo.png');

// ---------- AÇILIŞ EKRANI (LOGO) ----------
const INTRO_MIN_MS = 1800;
const FTL_GREEN = '#2EE59D';
function IntroSplashScreen() {
  const fade = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.86)).current;
  const bar = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 650, useNativeDriver: true }),
      Animated.spring(scale, { toValue: 1, friction: 6, tension: 60, useNativeDriver: true }),
      Animated.timing(bar, { toValue: 1, duration: INTRO_MIN_MS, useNativeDriver: false }),
    ]).start();
  }, []);
  return (
    <SafeAreaView style={[s.root, { alignItems: 'center', justifyContent: 'center' }]}>
      <Animated.View style={{ opacity: fade, transform: [{ scale }], alignItems: 'center' }}>
        <Image
          source={FTL_LOGO}
          style={{ width: 250, height: 250, borderRadius: 36, borderWidth: 1, borderColor: '#1E3A34' }}
          resizeMode="cover"
        />
      </Animated.View>
      <View style={{ width: 160, height: 4, borderRadius: 2, backgroundColor: C.line, marginTop: 28, overflow: 'hidden' }}>
        <Animated.View
          style={{
            height: 4,
            borderRadius: 2,
            backgroundColor: FTL_GREEN,
            width: bar.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }),
          }}
        />
      </View>
    </SafeAreaView>
  );
}

// ---------- TİPLER ----------
type Pos = 'KL' | 'STP' | 'SĞB' | 'SLB' | 'ÖL' | 'MO' | 'OO' | 'SĞK' | 'SLK' | 'ST';
type Style =
  | 'Hücum'
  | 'Dengeli'
  | 'Savunma'
  | 'Gegenpres'
  | 'Tiki Taka'
  | 'Uzun Top'
  | 'Kanat Oyunu'
  | 'Kontra Atak'
  | 'Komple Hücum'
  | 'Komple Savunma';
type Foot = 'Sağ' | 'Sol' | 'Çift';
type CupType = 'UCL' | 'UEL' | 'UECL';
type EuroStage = 'Lig' | 'Play-Off' | 'Son 16' | 'Çeyrek Final' | 'Yarı Final' | 'Final';
type DomStage = 'Son 16' | 'Çeyrek Final' | 'Yarı Final' | 'Final';
type Phase = 'summer' | 'winter' | 'season' | 'intl_break';
type LoanStatus = 'none' | 'loaned_out' | 'loaned_in';
type PressLevel = 'Düşük' | 'Dengeli' | 'Yüksek';
type MatchTempoCmd = 'normal' | 'all_out_attack' | 'time_waste';
type SetPieceRole = 'captain' | 'penalty' | 'rightCorner' | 'leftCorner' | 'shortFreeKick' | 'longFreeKick';
type GamePlanSection = 'formasyon' | 'taktikler' | 'takimrolu';
type LeagueSection = 'tablo' | 'fikstur' | 'gol' | 'asist';
type EuroSection = 'kupa' | 'fikstur' | 'gol' | 'asist' | 'katsayi';
type CupSection = 'kupa' | 'gol' | 'asist';
type DataBankSection = 'ligler' | 'avrupa_kupalari' | 'dunya' | 'avrupa' | 'milli_oyuncular';
type CoachRole = 'assistant' | 'fitness' | 'youth' | 'gk';
type TrainingFocus = 'Dengeli' | 'Hücum' | 'Savunma' | 'Taktik' | 'Kondisyon';
type BoardRequestKey = 'academy' | 'training' | 'stadium' | 'budget';
type SortMode = 'rating' | 'pot' | 'age' | 'val';
type AgeFilter = 'ALL' | 'U21' | 'PRIME' | 'VET';
type MarketMode = 'all' | 'sale' | 'loan' | 'free';
type ArchetypeKey =
  | 'tower_st'
  | 'agile_finisher'
  | 'aerial_cb'
  | 'physical_cb'
  | 'tall_gk'
  | 'ball_winner'
  | 'inverted_winger'
  | 'direct_winger'
  | 'agile_playmaker'
  | 'strong_build'
  | 'agile_light'
  | 'balanced_phys';

type LogoStyleId =
  | 'c01_round_classic'
  | 'c02_round_double_ring'
  | 'c03_round_split_v'
  | 'c04_round_split_h'
  | 'c05_round_stripes_v'
  | 'c06_round_stripes_h'
  | 'c07_flat_shield'
  | 'c08_flat_shield_frame'
  | 'c09_flat_shield_split'
  | 'c10_flat_shield_stripes'
  | 'c11_flat_shield_top_band'
  | 'c12_ellipse_classic'
  | 'c13_ellipse_split'
  | 'c14_ellipse_frame'
  | 'c15_ellipse_stripes'
  | 'c16_diamond_square'
  | 'c17_diamond_split'
  | 'c18_diamond_frame'
  | 'c19_pennant_flag'
  | 'c20_pennant_dual'
  | 'c21_pennant_stripes'
  | 'c22_triangle_down'
  | 'c23_triangle_up'
  | 'c24_triangle_split'
  | 'c25_hexagon_badge'
  | 'c26_hexagon_split'
  | 'c27_octagon_badge'
  | 'c28_arch_crest'
  | 'c29_medallion_belt'
  | 'c30_pillar_emblem'
  | 'c31_mci_crest'
  | 'c32_ars_crest'
  | 'c33_liv_crest'
  | 'c34_che_crest'
  | 'c35_mun_crest'
  | 'c36_tot_crest'
  | 'c37_avl_crest'
  | 'c38_hul_crest'
  | 'c39_nfo_crest'
  | 'c40_div2_round_ring'
  | 'c41_div2_shield_band'
  | 'c42_div2_shield_stripes'
  | 'c43_div2_hex_badge'
  | 'c44_div2_ellipse_frame'
  | 'c45_div2_diamond_crest'
  | 'c46_div2_sash_shield'
  | 'c52_eve_crest'
  | 'c53_sun_crest'
  | 'c54_cov_crest'
  | 'c55_lee_crest'
  | 'c56_bha_crest'
  | 'c57_cry_crest'
  | 'c58_bre_crest'
  | 'c59_ips_crest'
  | 'c60_ful_crest'
  | 'c61_bou_crest'
  | 'c62_new_crest'
  | 'c63_world_club_crest'
  | 'c64_real_club_crest';

type LangCode =
  | 'tr' | 'en' | 'es' | 'pt' | 'ar_ma'
  | 'de' | 'it' | 'fr' | 'nl' | 'hr'
  | 'no' | 'da' | 'sv' | 'ru' | 'uk'
  | 'pl' | 'el' | 'sr' | 'cs' | 'ro';

type LangMeta = { code: LangCode; flag: string; native: string; region: string };

type CareerProfileIdentity = {
  firstName: string;
  lastName: string;
  age: number;
  nationality: string;
};

type SeasonTargetSpec = {
  category: 'title' | 'euro' | 'cup' | 'top_half' | 'promotion' | 'survival';
  variant?: 'direct_promo' | 'promo_push' | 'div2_survival' | 'title' | 'euro' | 'top_half' | 'survival';
  labelTr: string;
  labelEn: string;
  targetRank: number;
  minEuroStage?: 'Son 16' | 'Çeyrek Final' | 'Yarı Final' | 'Final';
  minCupStage?: 'Yarı Final' | 'Final';
};

type CriticalReason = 'derby' | 'euro_critical' | 'title_race' | 'relegation' | 'cup_final';
type NewspaperTone = 'preview' | 'win' | 'draw' | 'loss' | 'crisis';
type NewspaperIssue = {
  id: string;
  phase: 'pre' | 'post';
  reason: CriticalReason;
  reasonLabel: string;
  tone: NewspaperTone;
  editionMeta: string;
  matchLine: string;
  scoreBadge?: string;
  headline: string;
  subhead: string;
  legendName: string;
  legendRole: string;
  legendQuote: string;
  secondLegendName?: string;
  secondLegendQuote?: string;
  fanQuote: string;
  trustSnapshot: number;
  editionTag?: string;
  ctaLabel?: string;
};

type RetiredRegenEntry = {
  name: string;
  pos: Pos;
  pos2?: Pos | null;
  height: number;
  weight: number;
  foot: Foot;
  nationKey?: string;
  clubName: string;
  peakRating: number;
  dueSeason: number;
};

// ---------- ULUSLARARASI TURNUVA & VERİ BANKASI TİPLERİ ----------
type IntlKind = 'EURO' | 'WC';
type IntlFinalStage = 'Grup' | 'Son 32' | 'Son 16' | 'Çeyrek Final' | 'Yarı Final' | 'Final';
type Confed = 'UEFA' | 'CONMEBOL' | 'CONCACAF' | 'CAF' | 'AFC' | 'OFC';
type NationTeam = {
  id: string;
  countryKey: string;
  flag: string;
  rating: number;
  confed: Confed;
};
type QualRow = {
  teamId: string;
  group: string;
  p: number;
  w: number;
  d: number;
  l: number;
  gf: number;
  ga: number;
  gd: number;
  pts: number;
};
type QualMatch = {
  id: string;
  md: number;
  group: string;
  home: string;
  away: string;
  hg?: number;
  ag?: number;
};
type FinalMatch = {
  id: string;
  stage: IntlFinalStage;
  group?: string;
  home: string;
  away: string;
  hg: number;
  ag: number;
  penH?: number;
  penA?: number;
};
type IntlFinalEdition = {
  kind: IntlKind;
  year: number;
  groups: Record<string, QualRow[]>;
  knockout: FinalMatch[];
  championId: string;
  runnerUpId: string;
};
type IntlCallupReport = {
  id: string;
  season: number;
  week: number;
  eventLabel: string;
  playerId: string;
  playerName: string;
  pos: Pos;
  nationKey: string;
  nationFlag: string;
  opponentKey?: string;
  opponentFlag?: string;
  scoreLine?: string;
  minutes: number;
  goals: number;
  assists: number;
  matchSummary: string;
};
type IntlCycleState = {
  activeKind: IntlKind;
  targetYear: number;
  qualGroups: Record<string, string[]>;
  qualMatches: QualMatch[];
  qualMdPlayed: number;
  totalQualMds: number;
  euroHistory: IntlFinalEdition[];
  wcHistory: IntlFinalEdition[];
  callupReports: IntlCallupReport[];
  playedBreakWeeks: number[];
};

type WorldLeaguePlayerStat = {
  id: string;
  name: string;
  teamName: string;
  pos: Pos;
  goals: number;
  assists: number;
};
type WorldLeagueSnapshot = {
  leagueId: string;
  rows: Row[];
  topStats: WorldLeaguePlayerStat[];
  weekSimulated: number;
  results?: { week: number; home: string; away: string; hg: number; ag: number }[];
};

type SetPieceAssignments = {
  captain: string[];
  penalty: string[];
  rightCorner: string[];
  leftCorner: string[];
  shortFreeKick: string[];
  longFreeKick: string[];
};

type StaffCoach = {
  id: string;
  name: string;
  role: CoachRole;
  stars: number;
  yearsAtClub: number;
  age: number;
  wage: number;
  fee: number;
};

type Player = {
  id: string; name: string; pos: Pos; pos2?: Pos | null; rating: number; age: number;
  height: number; weight: number; foot: Foot; nationKey?: string;
  form: number; morale: number; inj: number; injReason?: string; val: number;
  goals: number; assists: number; apps: number;
  euGoals: number; euAssists: number; euApps: number;
  cupGoals: number; cupAssists: number; cupApps: number;
  cGoals: number; cAssists: number; cApps: number;
  intlApps?: number; intlGoals?: number; intlAssists?: number; intlMins?: number;
  wage: number; contract: number;
  yellows: number; reds: number; susp: number; suspReason?: string;
  pot?: number;
  devProgress?: number;
  retiring?: boolean;
  sellLockSeason?: number;
  forSale?: boolean;
  forLoan?: boolean;
  loanStatus?: LoanStatus;
  loanClub?: string;
  loanWeeks?: number;
  loanWageShare?: number;
  loanFee?: number;
  buyOptionFee?: number;
};

type ClubListedPlayer = {
  player: Player;
  clubId: string;
  clubName: string;
  leagueName: string;
  fee: number;
  loanWeeks?: number;
  buyOptionFee?: number;
};

type Team = {
  id: string;
  name: string;
  rating: number;
  players: Player[];
  formation: string;
  style: Style;
  xi: string[];
  budget: number;
  setPieces: SetPieceAssignments;
  boardGoal?: string;
  staff?: Partial<Record<CoachRole, StaffCoach>>;
  trainingFocus?: TrainingFocus;
  trainingFacilityLevel?: number;
  stadiumLevel?: number;
  defHard?: DefenseHardness;
  pressLevel?: PressLevel;
};

type MatchEvent = {
  minute: number; team: 'home' | 'away'; player: string; pid: string;
  kind: 'goal' | 'yellow' | 'red' | 'miss' | 'sub' | 'attack' | 'note';
  assist?: string; assistId?: string;
  detail?: 'direct' | 'second_yellow' | 'header' | 'set_piece' | 'cut_inside' | 'penalty' | 'own_goal';
  commentary?: string;
};
type Match = {
  week: number; home: string; away: string; hg?: number; ag?: number; events?: MatchEvent[];
  stage?: EuroStage | DomStage; round?: number; leg?: number; penH?: number; penA?: number;
};
type Row = { teamId: string; name: string; p: number; w: number; d: number; l: number; gf: number; ga: number; gd: number; pts: number };
type TeamSeed = { name: string; rating: number };
type QuotaEntry = { ucl: number; uel: number; uecl: number };
type League = {
  id: string; name: string; country: string; cupName: string;
  ucl: number; uel: number; uecl: number; rel: number;
  isSecondDiv?: boolean;
  teams: TeamSeed[]; secondDiv: TeamSeed[];
};
type EuroState = {
  cup: CupType;
  rivals: Team[];
  leagueIds: string[];
  leagueMatches: Match[];
  knockout: Match[];
  eliminated: boolean;
  champion: boolean;
};
type DomesticCupState = {
  name: string;
  extraTeams: Team[];
  matches: Match[];
  usedOppIds: string[];
  eliminated: boolean;
  champion: boolean;
};
type AcademyState = {
  level: number;
  youth: Player[];
  trainedWeek: number;
  pendingAge20: Player[];
};
type Trophy = {
  season: number;
  club: string;
  title: string;
  kind: 'league' | 'cup' | 'ucl' | 'uel' | 'uecl';
};
type ManagerProfile = {
  identity?: CareerProfileIdentity;
  rep: number;
  played: number;
  w: number;
  d: number;
  l: number;
  gf: number;
  ga: number;
  trophies: Trophy[];
  clubs: string[];
  stars?: number;
  lastGrade?: SeasonGrade;
  campSeason?: number;
  campGain?: number;
};
type SeasonGrade = 'A' | 'B' | 'C' | 'D' | 'F';
type IncomingOffer = {
  id: string;
  playerId: string;
  club: string;
  clubId?: string;
  intent: 'buy' | 'loan';
  amount: number;
  maxAmount: number;
  buyOptionFee?: number;
  round: number;
  expiresWeek: number;
  finalWarning?: boolean;
};
type FutureTransfer = {
  id: string;
  sourceTeamId: string;
  sourceTeamName: string;
  player: Player;
  fee: number;
  agreedSeason: number;
};
type JobOffer = {
  id: string;
  leagueId: string;
  teamIndex: number;
  teamName: string;
  leagueName: string;
  country: string;
  rating: number;
  budget: number;
  cupNote: string;
  minStars: number;
  reasonTag?: string;
};
type Game = {
  leagueId: string | null; teamId: string | null; teams: Team[]; matches: Match[];
  worldTeams?: Team[];
  worldLeagues?: Record<string, WorldLeagueSnapshot>;
  retiredRegens?: RetiredRegenEntry[];
  pool: TeamSeed[]; euro: EuroState | null; cup: DomesticCupState | null; academy: AcademyState;
  intlCycle?: IntlCycleState;
  profile: ManagerProfile; offers: IncomingOffer[]; futureTransfers: FutureTransfer[]; jobOffers: JobOffer[];
  countryPoints: Record<string, number>;
  seasonCoeffHistory?: Record<number, Record<string, number>>;
  leagueQuotas: Record<string, QuotaEntry>;
  week: number; season: number;
  clubSaleList: ClubListedPlayer[];
  clubLoanList: ClubListedPlayer[];
  freeAgents: Player[];
  coachMarket: StaffCoach[];
  news: string[]; history: string[]; trust: number; over: boolean; overReason?: 'trust' | 'relegated';
  phase?: Phase; breakWeeks?: number;
  usedBoardRequestsWindow?: string;
  usedBoardRequests?: Partial<Record<BoardRequestKey, boolean>>;
  savedAt?: number;
};
type SlotSummary = {
  slot: number;
  teamName: string;
  leagueId: string;
  leagueName: string;
  season: number;
  week: number;
  totalWeeks: number;
  pos: number;
  budget: number;
  trophies: number;
  over: boolean;
  savedAt: number;
};

type MatchStats = {
  possHome: number;
  shotsHome: number;
  shotsAway: number;
  onTargetHome: number;
  onTargetAway: number;
  cornersHome: number;
  cornersAway: number;
  passesHome: number;
  passesAway: number;
  passAccHome: number;
  passAccAway: number;
  bigChanceHome: number;
  bigChanceAway: number;
};

type PlayerMatchRating = {
  pid: string;
  name: string;
  pos: Pos;
  isMine: boolean;
  rating: number;
  goals: number;
  assists: number;
  yellows: number;
  reds: number;
};

type LiveResult = {
  hg: number; ag: number; events: MatchEvent[];
  penH?: number; penA?: number;
  playedIds: string[];
  finalFormation: string;
  stats: MatchStats;
  playerRatings: PlayerMatchRating[];
  motm: PlayerMatchRating | null;
};
type LiveSession = {
  kind: 'league' | 'euro' | 'cup';
  match: Match;
  myTeam: Team;
  oppTeam: Team;
  iAmHome: boolean;
  neutral: boolean;
  knockout: boolean;
  aggBaseHome?: number;
  aggBaseAway?: number;
  subtitle: string;
  badgeColor?: string;
  matchDay?: MatchDayInfo;
};

type RealPlayerSeed = [
  string,
  Pos,
  number,
  number,
  (number | null)?,
  (number | null)?,
  (Pos | null)?,
  number?,
  (Foot | null)?,
  (string | null)?
];

const ERZURUM_GENCLER_TEAM = 'Erzurum Üniversiteli Gençler SK';
const ACADEMY_CAPACITY = 15;
const LANG_STORAGE_KEY = 'futbol-menajer-lang-v1';
const PROFILE_STORAGE_KEY = 'futbol-menajer-career-profile-v1';
const INTL_BREAK_WEEKS = [5, 11, 19, 27];

const DEFAULT_CAREER_IDENTITY: CareerProfileIdentity = {
  firstName: '',
  lastName: '',
  age: 35,
  nationality: 'Türkiye',
};

const SIX_LEAGUE_PAIRS: [string, string][] = [
  ['premier', 'championship'],
  ['laliga', 'laliga2'],
  ['bundesliga', 'bundesliga2'],
  ['seriea', 'serieb'],
  ['ligue1', 'ligue2'],
  ['superlig', 'tff1lig'],
];

type EuroPrizeEntry = {
  loss: number;
  draw: number;
  win: number;
  roundOf16: number;
  quarterFinal: number;
  semiFinal: number;
  final: number;
  champion: number;
};

const EURO_PRIZE_MONEY: Record<CupType, EuroPrizeEntry> = {
  UECL: { loss: 0.2, draw: 0.4, win: 0.8, roundOf16: 2.0, quarterFinal: 2.0, semiFinal: 3.0, final: 4.0, champion: 5.0 },
  UEL: { loss: 0.3, draw: 0.6, win: 1.2, roundOf16: 3.0, quarterFinal: 3.0, semiFinal: 4.0, final: 5.0, champion: 7.0 },
  UCL: { loss: 0.4, draw: 0.8, win: 1.6, roundOf16: 4.0, quarterFinal: 5.0, semiFinal: 6.0, final: 8.0, champion: 10.0 },
};

const QUOTA_TIERS_23: QuotaEntry[] = [
  { ucl: 5, uel: 3, uecl: 1 }, { ucl: 5, uel: 2, uecl: 1 }, { ucl: 4, uel: 2, uecl: 2 },
  { ucl: 4, uel: 2, uecl: 2 }, { ucl: 3, uel: 2, uecl: 2 }, { ucl: 2, uel: 2, uecl: 3 },
  { ucl: 2, uel: 2, uecl: 2 }, { ucl: 1, uel: 2, uecl: 2 }, { ucl: 1, uel: 2, uecl: 2 },
  { ucl: 2, uel: 1, uecl: 1 }, { ucl: 2, uel: 1, uecl: 1 }, { ucl: 1, uel: 2, uecl: 1 },
  { ucl: 1, uel: 2, uecl: 1 }, { ucl: 1, uel: 0, uecl: 3 }, { ucl: 1, uel: 1, uecl: 2 },
  { ucl: 0, uel: 1, uecl: 2 }, { ucl: 0, uel: 1, uecl: 2 }, { ucl: 1, uel: 1, uecl: 1 },
  { ucl: 0, uel: 2, uecl: 0 }, { ucl: 0, uel: 1, uecl: 1 }, { ucl: 0, uel: 1, uecl: 1 },
  { ucl: 0, uel: 1, uecl: 1 }, { ucl: 0, uel: 0, uecl: 2 },
];
// ---------- 20 DİL DESTEĞİ ----------
const LANGUAGES: LangMeta[] = [
  { code: 'tr', flag: '🇹🇷', native: 'Türkçe', region: 'Türkiye' },
  { code: 'en', flag: '🇬🇧', native: 'English', region: 'UK • Global' },
  { code: 'es', flag: '🇪🇸', native: 'Español', region: 'ES • LATAM' },
  { code: 'pt', flag: '🇵🇹', native: 'Português', region: 'PT • BR' },
  { code: 'ar_ma', flag: '🇲🇦🇸🇦', native: 'العربية', region: 'المغرب • السعودية • MENA' },
  { code: 'de', flag: '🇩🇪', native: 'Deutsch', region: 'DE • AT • CH' },
  { code: 'it', flag: '🇮🇹', native: 'Italiano', region: 'Italia' },
  { code: 'fr', flag: '🇫🇷', native: 'Français', region: 'FR • BE • CH' },
  { code: 'nl', flag: '🇳🇱', native: 'Nederlands', region: 'NL • BE' },
  { code: 'hr', flag: '🇭🇷', native: 'Hrvatski', region: 'Hrvatska' },
  { code: 'no', flag: '🇳🇴', native: 'Norsk', region: 'Norge' },
  { code: 'da', flag: '🇩🇰', native: 'Dansk', region: 'Danmark' },
  { code: 'sv', flag: '🇸🇪', native: 'Svenska', region: 'Sverige' },
  { code: 'ru', flag: '🇷🇺', native: 'Русский', region: 'Россия' },
  { code: 'uk', flag: '🇺🇦', native: 'Українська', region: 'Україна' },
  { code: 'pl', flag: '🇵🇱', native: 'Polski', region: 'Polska' },
  { code: 'el', flag: '🇬🇷', native: 'Ελληνικά', region: 'Ελλάδα' },
  { code: 'sr', flag: '🇷🇸', native: 'Srpski', region: 'Srbija' },
  { code: 'cs', flag: '🇨🇿', native: 'Čeština', region: 'Česko' },
  { code: 'ro', flag: '🇷🇴', native: 'Română', region: 'România' },
];

const POS_SHORT_I18N: Record<LangCode, Record<Pos, string>> = {
  tr: { KL: 'KL', STP: 'STP', SĞB: 'SĞB', SLB: 'SLB', ÖL: 'ÖL', MO: 'MO', OO: 'OO', SĞK: 'SĞK', SLK: 'SLK', ST: 'ST' },
  en: { KL: 'GK', STP: 'CB', SĞB: 'RB', SLB: 'LB', ÖL: 'CDM', MO: 'CM', OO: 'CAM', SĞK: 'RW', SLK: 'LW', ST: 'ST' },
  es: { KL: 'POR', STP: 'DFC', SĞB: 'LD', SLB: 'LI', ÖL: 'MCD', MO: 'MC', OO: 'MCO', SĞK: 'ED', SLK: 'EI', ST: 'DC' },
  pt: { KL: 'GR', STP: 'DC', SĞB: 'DD', SLB: 'DE', ÖL: 'MDC', MO: 'MC', OO: 'MCO', SĞK: 'ED', SLK: 'EE', ST: 'PL' },
  de: { KL: 'TW', STP: 'IV', SĞB: 'RV', SLB: 'LV', ÖL: 'ZDM', MO: 'ZM', OO: 'ZOM', SĞK: 'RF', SLK: 'LF', ST: 'ST' },
  it: { KL: 'POR', STP: 'DC', SĞB: 'TD', SLB: 'TS', ÖL: 'CDC', MO: 'CC', OO: 'COC', SĞK: 'AD', SLK: 'AS', ST: 'ATT' },
  fr: { KL: 'GB', STP: 'DC', SĞB: 'DD', SLB: 'DG', ÖL: 'MDC', MO: 'MC', OO: 'MOC', SĞK: 'AD', SLK: 'AG', ST: 'BU' },
  nl: { KL: 'DM', STP: 'CV', SĞB: 'RA', SLB: 'LA', ÖL: 'CVM', MO: 'CM', OO: 'CAM', SĞK: 'RB', SLK: 'LB', ST: 'SP' },
  hr: { KL: 'GK', STP: 'CB', SĞB: 'DB', SLB: 'LB', ÖL: 'ZV', MO: 'SV', OO: 'OV', SĞK: 'DK', SLK: 'LK', ST: 'NAP' },
  no: { KL: 'K', STP: 'MS', SĞB: 'HB', SLB: 'VB', ÖL: 'DM', MO: 'SM', OO: 'OM', SĞK: 'HV', SLK: 'VV', ST: 'SP' },
  da: { KL: 'MÅ', STP: 'CB', SĞB: 'HB', SLB: 'VB', ÖL: 'DM', MO: 'CM', OO: 'OM', SĞK: 'HK', SLK: 'VK', ST: 'AN' },
  sv: { KL: 'MV', STP: 'MB', SĞB: 'HB', SLB: 'VB', ÖL: 'DM', MO: 'CM', OO: 'OM', SĞK: 'HY', SLK: 'VY', ST: 'AN' },
  ru: { KL: 'ВРТ', STP: 'ЦЗ', SĞB: 'ПЗ', SLB: 'ЛЗ', ÖL: 'ЦОП', MO: 'ЦП', OO: 'ЦАП', SĞK: 'ПВ', SLK: 'ЛВ', ST: 'НАП' },
  uk: { KL: 'ВРТ', STP: 'ЦЗ', SĞB: 'ПЗ', SLB: 'ЛЗ', ÖL: 'ОПЗ', MO: 'ЦПЗ', OO: 'АПЗ', SĞK: 'ПВ', SLK: 'ЛВ', ST: 'НАП' },
  pl: { KL: 'BR', STP: 'ŚO', SĞB: 'PO', SLB: 'LO', ÖL: 'ŚPD', MO: 'ŚP', OO: 'ŚPO', SĞK: 'PS', SLK: 'LS', ST: 'N' },
  el: { KL: 'ΤΦ', STP: 'ΚΑ', SĞB: 'ΔΑ', SLB: 'ΑΑ', ÖL: 'ΑΜ', MO: 'ΚΜ', OO: 'ΕΜ', SĞK: 'ΔΕ', SLK: 'ΑΕ', ST: 'ΕΠ' },
  sr: { KL: 'GK', STP: 'ŠT', SĞB: 'DB', SLB: 'LB', ÖL: 'ZV', MO: 'CV', OO: 'OV', SĞK: 'DK', SLK: 'LK', ST: 'NAP' },
  cs: { KL: 'BR', STP: 'ST', SĞB: 'PO', SLB: 'LO', ÖL: 'DZ', MO: 'SZ', OO: 'OZ', SĞK: 'PK', SLK: 'LK', ST: 'ÚT' },
  ro: { KL: 'POR', STP: 'FC', SĞB: 'FD', SLB: 'FS', ÖL: 'MÎ', MO: 'MC', OO: 'MO', SĞK: 'AD', SLK: 'AS', ST: 'AT' },
  ar_ma: { KL: 'حارس', STP: 'قلب', SĞB: 'ظ.ي', SLB: 'ظ.س', ÖL: 'ارت', MO: 'وسط', OO: 'صان', SĞK: 'ج.ي', SLK: 'ج.س', ST: 'مها' },
};

const POS_FULL_I18N: Record<LangCode, Record<Pos, string>> = {
  tr: { KL: 'Kaleci', STP: 'Stoper', SĞB: 'Sağ Bek', SLB: 'Sol Bek', ÖL: 'Ön Libero', MO: 'Merkez Orta Saha', OO: 'Ofansif Orta Saha', SĞK: 'Sağ Kanat', SLK: 'Sol Kanat', ST: 'Santrafor' },
  en: { KL: 'Goalkeeper', STP: 'Center Back', SĞB: 'Right Back', SLB: 'Left Back', ÖL: 'Defensive Midfielder', MO: 'Central Midfielder', OO: 'Attacking Midfielder', SĞK: 'Right Winger', SLK: 'Left Winger', ST: 'Striker' },
  es: { KL: 'Portero', STP: 'Defensa Central', SĞB: 'Lateral Derecho', SLB: 'Lateral Izquierdo', ÖL: 'Mediocentro Defensivo', MO: 'Mediocentro', OO: 'Mediapunta', SĞK: 'Extremo Derecho', SLK: 'Extremo Izquierdo', ST: 'Delantero Centro' },
  pt: { KL: 'Guarda-Redes', STP: 'Defesa Central', SĞB: 'Lateral Direito', SLB: 'Lateral Esquerdo', ÖL: 'Médio Defensivo', MO: 'Médio Centro', OO: 'Médio Ofensivo', SĞK: 'Extremo Direito', SLK: 'Extremo Esquerdo', ST: 'Ponta de Lança' },
  de: { KL: 'Torwart', STP: 'Innenverteidiger', SĞB: 'Rechtsverteidiger', SLB: 'Linksverteidiger', ÖL: 'Defensives Mittelfeld', MO: 'Zentrales Mittelfeld', OO: 'Offensives Mittelfeld', SĞK: 'Rechtsaußen', SLK: 'Linksaußen', ST: 'Mittelstürmer' },
  it: { KL: 'Portiere', STP: 'Difensore Centrale', SĞB: 'Terzino Destro', SLB: 'Terzino Sinistro', ÖL: 'Mediano', MO: 'Centrocampista', OO: 'Trequartista', SĞK: 'Ala Destra', SLK: 'Ala Sinistra', ST: 'Attaccante' },
  fr: { KL: 'Gardien', STP: 'Défenseur Central', SĞB: 'Arrière Droit', SLB: 'Arrière Gauche', ÖL: 'Milieu Défensif', MO: 'Milieu Central', OO: 'Milieu Offensif', SĞK: 'Ailier Droit', SLK: 'Ailier Gauche', ST: 'Avant-Centre' },
  nl: { KL: 'Doelman', STP: 'Centrale Verdediger', SĞB: 'Rechtsback', SLB: 'Linksback', ÖL: 'Verdedigende Middenvelder', MO: 'Centrale Middenvelder', OO: 'Aanvallende Middenvelder', SĞK: 'Rechtsbuiten', SLK: 'Linksbuiten', ST: 'Spits' },
  hr: { KL: 'Vratar', STP: 'Stoper', SĞB: 'Desni Bek', SLB: 'Lijevi Bek', ÖL: 'Zadnji Vezni', MO: 'Središnji Vezni', OO: 'Ofenzivni Vezni', SĞK: 'Desno Krilo', SLK: 'Lijevo Krilo', ST: 'Napadač' },
  no: { KL: 'Keeper', STP: 'Midtstopper', SĞB: 'Høyreback', SLB: 'Venstreback', ÖL: 'Defensiv Midtbane', MO: 'Sentral Midtbane', OO: 'Offensiv Midtbane', SĞK: 'Høyreving', SLK: 'Venstreving', ST: 'Spiss' },
  da: { KL: 'Målmand', STP: 'Midterforsvarer', SĞB: 'Højre Back', SLB: 'Venstre Back', ÖL: 'Defensiv Midtbane', MO: 'Central Midtbane', OO: 'Offensiv Midtbane', SĞK: 'Højre Kant', SLK: 'Venstre Kant', ST: 'Angriber' },
  sv: { KL: 'Målvakt', STP: 'Mittback', SĞB: 'Högerback', SLB: 'Vänsterback', ÖL: 'Defensiv Mittfältare', MO: 'Central Mittfältare', OO: 'Offensiv Mittfältare', SĞK: 'Högerytter', SLK: 'Vänsterytter', ST: 'Anfallare' },
  ru: { KL: 'Вратарь', STP: 'Центр. защитник', SĞB: 'Правый защитник', SLB: 'Левый защитник', ÖL: 'Опорный полузащитник', MO: 'Центр. полузащитник', OO: 'Атак. полузащитник', SĞK: 'Правый вингер', SLK: 'Левый вингер', ST: 'Нападающий' },
  uk: { KL: 'Воротар', STP: 'Центр. захисник', SĞB: 'Правий захисник', SLB: 'Лівий захисник', ÖL: 'Опорний півзахисник', MO: 'Центр. півзахисник', OO: 'Атак. півзахисник', SĞK: 'Правий вінгер', SLK: 'Лівий вінгер', ST: 'Нападник' },
  pl: { KL: 'Bramkarz', STP: 'Środkowy Obrońca', SĞB: 'Prawy Obrońca', SLB: 'Lewy Obrońca', ÖL: 'Defensywny Pomocnik', MO: 'Środkowy Pomocnik', OO: 'Ofensywny Pomocnik', SĞK: 'Prawy Skrzydłowy', SLK: 'Lewy Skrzydłowy', ST: 'Napastnik' },
  el: { KL: 'Τερματοφύλακας', STP: 'Κεντρικός Αμυντικός', SĞB: 'Δεξί Μπακ', SLB: 'Αριστερό Μπακ', ÖL: 'Αμυντικός Μέσος', MO: 'Κεντρικός Μέσος', OO: 'Επιθετικός Μέσος', SĞK: 'Δεξί Εξτρέμ', SLK: 'Αριστερό Εξτρέμ', ST: 'Επιθετικός' },
  sr: { KL: 'Golman', STP: 'Štoper', SĞB: 'Desni Bek', SLB: 'Levi Bek', ÖL: 'Zadnji Vezni', MO: 'Centralni Vezni', OO: 'Ofanzivni Vezni', SĞK: 'Desno Krilo', SLK: 'Levo Krilo', ST: 'Napadač' },
  cs: { KL: 'Brankář', STP: 'Stoper', SĞB: 'Pravý Obránce', SLB: 'Levý Obránce', ÖL: 'Defenzivní Záložník', MO: 'Střední Záložník', OO: 'Ofenzivní Záložník', SĞK: 'Pravé Křídlo', SLK: 'Levé Křídlo', ST: 'Útočník' },
  ro: { KL: 'Portar', STP: 'Fundaș Central', SĞB: 'Fundaș Dreapta', SLB: 'Fundaș Stânga', ÖL: 'Mijlocaș Defensiv', MO: 'Mijlocaș Central', OO: 'Mijlocaș Ofensiv', SĞK: 'Extremă Dreapta', SLK: 'Extremă Stânga', ST: 'Atacant' },
  ar_ma: { KL: 'حارس مرمى', STP: 'قلب دفاع', SĞB: 'ظهير أيمن', SLB: 'ظهير أيسر', ÖL: 'وسط ارتكاز', MO: 'وسط ميدان', OO: 'صانع ألعاب', SĞK: 'جناح أيمن', SLK: 'جناح أيسر', ST: 'رأس حربة' },
};

const STYLE_LABELS: Record<LangCode, Record<Style, string>> = {
  tr: { 'Hücum': 'Hücum', 'Dengeli': 'Dengeli', 'Savunma': 'Savunma', 'Gegenpres': 'Gegenpres', 'Tiki Taka': 'Tiki Taka', 'Uzun Top': 'Uzun Top', 'Kanat Oyunu': 'Kanat Oyunu', 'Kontra Atak': 'Kontra Atak', 'Komple Hücum': 'Komple Hücum', 'Komple Savunma': 'Komple Savunma' },
  en: { 'Hücum': 'Attacking', 'Dengeli': 'Balanced', 'Savunma': 'Defensive', 'Gegenpres': 'Gegenpress', 'Tiki Taka': 'Tiki-Taka', 'Uzun Top': 'Long Ball', 'Kanat Oyunu': 'Wing Play', 'Kontra Atak': 'Counter-Attack', 'Komple Hücum': 'All-Out Attack', 'Komple Savunma': 'Park the Bus' },
  es: { 'Hücum': 'Ofensivo', 'Dengeli': 'Equilibrado', 'Savunma': 'Defensivo', 'Gegenpres': 'Presión Alta', 'Tiki Taka': 'Tiki-Taka', 'Uzun Top': 'Balón Largo', 'Kanat Oyunu': 'Juego de Bandas', 'Kontra Atak': 'Contraataque', 'Komple Hücum': 'Ataque Total', 'Komple Savunma': 'Cerrojo Total' },
  pt: { 'Hücum': 'Ofensivo', 'Dengeli': 'Equilibrado', 'Savunma': 'Defensivo', 'Gegenpres': 'Pressão Alta', 'Tiki Taka': 'Tiki-Taka', 'Uzun Top': 'Bola Longa', 'Kanat Oyunu': 'Jogo pelas Alas', 'Kontra Atak': 'Contra-Ataque', 'Komple Hücum': 'Ataque Total', 'Komple Savunma': 'Retranca Total' },
  de: { 'Hücum': 'Offensiv', 'Dengeli': 'Ausgewogen', 'Savunma': 'Defensiv', 'Gegenpres': 'Gegenpressing', 'Tiki Taka': 'Tiki-Taka', 'Uzun Top': 'Langer Ball', 'Kanat Oyunu': 'Flügelspiel', 'Kontra Atak': 'Konter', 'Komple Hücum': 'Totaler Angriff', 'Komple Savunma': 'Abwehrriegel' },
  it: { 'Hücum': 'Offensivo', 'Dengeli': 'Equilibrato', 'Savunma': 'Difensivo', 'Gegenpres': 'Gegenpressing', 'Tiki Taka': 'Tiki-Taka', 'Uzun Top': 'Palla Lunga', 'Kanat Oyunu': 'Gioco sulle Fasce', 'Kontra Atak': 'Contropiede', 'Komple Hücum': 'Attacco Totale', 'Komple Savunma': 'Catenaccio' },
  fr: { 'Hücum': 'Offensif', 'Dengeli': 'Équilibré', 'Savunma': 'Défensif', 'Gegenpres': 'Gegenpress', 'Tiki Taka': 'Tiki-Taka', 'Uzun Top': 'Jeu Long', 'Kanat Oyunu': 'Jeu sur les Ailes', 'Kontra Atak': 'Contre-Attaque', 'Komple Hücum': 'Attaque Totale', 'Komple Savunma': 'Bloc Bas' },
  nl: { 'Hücum': 'Aanvallend', 'Dengeli': 'Gebalanceerd', 'Savunma': 'Verdedigend', 'Gegenpres': 'Gegenpress', 'Tiki Taka': 'Tiki-Taka', 'Uzun Top': 'Lange Bal', 'Kanat Oyunu': 'Vleugelspel', 'Kontra Atak': 'Counter', 'Komple Hücum': 'Totaal Aanval', 'Komple Savunma': 'Slot op de Deur' },
  hr: { 'Hücum': 'Napadački', 'Dengeli': 'Uravnoteženo', 'Savunma': 'Obrambeno', 'Gegenpres': 'Gegenpres', 'Tiki Taka': 'Tiki-Taka', 'Uzun Top': 'Duge Lopte', 'Kanat Oyunu': 'Igra po Krilima', 'Kontra Atak': 'Kontranapad', 'Komple Hücum': 'Potpuni Napad', 'Komple Savunma': 'Bunker' },
  no: { 'Hücum': 'Offensiv', 'Dengeli': 'Balansert', 'Savunma': 'Defensiv', 'Gegenpres': 'Gegenpress', 'Tiki Taka': 'Tiki-Taka', 'Uzun Top': 'Langball', 'Kanat Oyunu': 'Kantspill', 'Kontra Atak': 'Kontring', 'Komple Hücum': 'Fullt Angrep', 'Komple Savunma': 'Total Forsvar' },
  da: { 'Hücum': 'Offensiv', 'Dengeli': 'Afbalanceret', 'Savunma': 'Defensiv', 'Gegenpres': 'Gegenpres', 'Tiki Taka': 'Tiki-Taka', 'Uzun Top': 'Lange Bolde', 'Kanat Oyunu': 'Fløjspil', 'Kontra Atak': 'Kontra', 'Komple Hücum': 'Alt Frem', 'Komple Savunma': 'Total Defensiv' },
  sv: { 'Hücum': 'Offensiv', 'Dengeli': 'Balanserad', 'Savunma': 'Defensiv', 'Gegenpres': 'Gegenpress', 'Tiki Taka': 'Tiki-Taka', 'Uzun Top': 'Långboll', 'Kanat Oyunu': 'Kantspel', 'Kontra Atak': 'Kontring', 'Komple Hücum': 'Total Offensiv', 'Komple Savunma': 'Total Defensiv' },
  ru: { 'Hücum': 'Атака', 'Dengeli': 'Баланс', 'Savunma': 'Оборона', 'Gegenpres': 'Гегенпрессинг', 'Tiki Taka': 'Тики-Така', 'Uzun Top': 'Длинный пас', 'Kanat Oyunu': 'Фланги', 'Kontra Atak': 'Контратака', 'Komple Hücum': 'Навал', 'Komple Savunma': 'Автобус' },
  uk: { 'Hücum': 'Атака', 'Dengeli': 'Баланс', 'Savunma': 'Захист', 'Gegenpres': 'Гегенпресинг', 'Tiki Taka': 'Тікі-Така', 'Uzun Top': 'Довгий пас', 'Kanat Oyunu': 'Фланги', 'Kontra Atak': 'Контратака', 'Komple Hücum': 'Тотальна атака', 'Komple Savunma': 'Автобус' },
  pl: { 'Hücum': 'Ofensywny', 'Dengeli': 'Zrównoważony', 'Savunma': 'Defensywny', 'Gegenpres': 'Gegenpressing', 'Tiki Taka': 'Tiki-Taka', 'Uzun Top': 'Długa Piłka', 'Kanat Oyunu': 'Gra Skrzydłami', 'Kontra Atak': 'Kontratak', 'Komple Hücum': 'Pełny Atak', 'Komple Savunma': 'Mur Obronny' },
  el: { 'Hücum': 'Επιθετικό', 'Dengeli': 'Ισορροπημένο', 'Savunma': 'Αμυντικό', 'Gegenpres': 'Gegenpress', 'Tiki Taka': 'Τίκι-Τάκα', 'Uzun Top': 'Μακρινές Μπαλιές', 'Kanat Oyunu': 'Πτέρυγες', 'Kontra Atak': 'Αντεπίθεση', 'Komple Hücum': 'Ολική Επίθεση', 'Komple Savunma': 'Πούλμαν' },
  sr: { 'Hücum': 'Napadački', 'Dengeli': 'Balansirano', 'Savunma': 'Defanzivno', 'Gegenpres': 'Gegenpres', 'Tiki Taka': 'Tiki-Taka', 'Uzun Top': 'Duge Lopte', 'Kanat Oyunu': 'Igra po Krilima', 'Kontra Atak': 'Kontranapad', 'Komple Hücum': 'Potpuni Napad', 'Komple Savunma': 'Bunker' },
  cs: { 'Hücum': 'Útočný', 'Dengeli': 'Vyvážený', 'Savunma': 'Obranný', 'Gegenpres': 'Gegenpres', 'Tiki Taka': 'Tiki-Taka', 'Uzun Top': 'Dlouhé Míče', 'Kanat Oyunu': 'Křídelní Hra', 'Kontra Atak': 'Protiútoky', 'Komple Hücum': 'Totální Útok', 'Komple Savunma': 'Beton' },
  ro: { 'Hücum': 'Ofensiv', 'Dengeli': 'Echilibrat', 'Savunma': 'Defensiv', 'Gegenpres': 'Gegenpress', 'Tiki Taka': 'Tiki-Taka', 'Uzun Top': 'Mingi Lungi', 'Kanat Oyunu': 'Joc pe Flancuri', 'Kontra Atak': 'Contraatac', 'Komple Hücum': 'Atac Total', 'Komple Savunma': 'Autobuz' },
  ar_ma: { 'Hücum': 'هجومي', 'Dengeli': 'متوازن', 'Savunma': 'دفاعي', 'Gegenpres': 'ضغط عالي', 'Tiki Taka': 'تيكي تاكا', 'Uzun Top': 'كرات طويلة', 'Kanat Oyunu': 'الأجنحة', 'Kontra Atak': 'مرتدات', 'Komple Hücum': 'هجوم شامل', 'Komple Savunma': 'دفاع محكم' },
};

const TRAINING_LABELS: Record<LangCode, Record<TrainingFocus, string>> = {
  tr: { Dengeli: 'Dengeli Program', Hücum: 'Hücum & Bitiricilik', Savunma: 'Savunma & Pozisyon', Taktik: 'Taktik & Duran Top', Kondisyon: 'Kondisyon & Toparlanma' },
  en: { Dengeli: 'Balanced Program', Hücum: 'Attack & Finishing', Savunma: 'Defense & Positioning', Taktik: 'Tactics & Set Pieces', Kondisyon: 'Fitness & Recovery' },
  es: { Dengeli: 'Programa Equilibrado', Hücum: 'Ataque y Definición', Savunma: 'Defensa y Posición', Taktik: 'Táctica y Balón Parado', Kondisyon: 'Físico y Recuperación' },
  pt: { Dengeli: 'Programa Equilibrado', Hücum: 'Ataque e Finalização', Savunma: 'Defesa e Posicionamento', Taktik: 'Tática e Bolas Paradas', Kondisyon: 'Físico e Recuperação' },
  de: { Dengeli: 'Ausgewogen', Hücum: 'Angriff & Abschluss', Savunma: 'Abwehr & Stellungsspiel', Taktik: 'Taktik & Standards', Kondisyon: 'Kondition & Erholung' },
  it: { Dengeli: 'Programma Equilibrato', Hücum: 'Attacco e Finalizzazione', Savunma: 'Difesa e Posizione', Taktik: 'Tattica e Palle Inattive', Kondisyon: 'Atletica e Recupero' },
  fr: { Dengeli: 'Programme Équilibré', Hücum: 'Attaque & Finition', Savunma: 'Défense & Placement', Taktik: 'Tactique & Coups de Pied', Kondisyon: 'Physique & Récupération' },
  nl: { Dengeli: 'Gebalanceerd', Hücum: 'Aanval & Afwerking', Savunma: 'Verdediging & Positie', Taktik: 'Tactiek & Standaards', Kondisyon: 'Conditie & Herstel' },
  hr: { Dengeli: 'Uravnotežen', Hücum: 'Napad i Završnica', Savunma: 'Obrana i Pozicija', Taktik: 'Taktika i Prekidi', Kondisyon: 'Kondicija i Oporavak' },
  no: { Dengeli: 'Balansert', Hücum: 'Angrep og Avslutning', Savunma: 'Forsvar og Posisjon', Taktik: 'Taktikk og Dødball', Kondisyon: 'Kondisjon og Hvile' },
  da: { Dengeli: 'Balanceret', Hücum: 'Angreb & Afslutning', Savunma: 'Forsvar & Position', Taktik: 'Taktik & Dødbolde', Kondisyon: 'Fysik & Restitution' },
  sv: { Dengeli: 'Balanserad', Hücum: 'Anfall & Avslut', Savunma: 'Försvar & Position', Taktik: 'Taktik & Fasta', Kondisyon: 'Kondition & Vila' },
  ru: { Dengeli: 'Баланс', Hücum: 'Атака и Завершение', Savunma: 'Оборона и Позиция', Taktik: 'Тактика и Стандарты', Kondisyon: 'Физика и Восст.' },
  uk: { Dengeli: 'Баланс', Hücum: 'Атака та Завершення', Savunma: 'Захист і Позиція', Taktik: 'Тактика і Стандарти', Kondisyon: 'Фізика та Відновл.' },
  pl: { Dengeli: 'Zrównoważony', Hücum: 'Atak i Wykończenie', Savunma: 'Obrona i Ustawienie', Taktik: 'Taktyka i Stałe Frag.', Kondisyon: 'Kondycja i Regen.' },
  el: { Dengeli: 'Ισορροπημένο', Hücum: 'Επίθεση & Τελείωμα', Savunma: 'Άμυνα & Τοποθέτηση', Taktik: 'Τακτική & Στημένα', Kondisyon: 'Φυσική Κατάσταση' },
  sr: { Dengeli: 'Balansiran', Hücum: 'Napad i Završnica', Savunma: 'Odbrana i Pozicija', Taktik: 'Taktika i Prekidi', Kondisyon: 'Kondicija i Oporavak' },
  cs: { Dengeli: 'Vyvážený', Hücum: 'Útok a Zakončení', Savunma: 'Obrana a Postavení', Taktik: 'Taktika a Standardky', Kondisyon: 'Kondice a Regen.' },
  ro: { Dengeli: 'Program Echilibrat', Hücum: 'Atac și Finalizare', Savunma: 'Apărare și Poziționare', Taktik: 'Tactică și Faze Fixe', Kondisyon: 'Condiție și Refacere' },
  ar_ma: { Dengeli: 'متوازن', Hücum: 'الهجوم والإنهاء', Savunma: 'الدفاع والتمركز', Taktik: 'التكتيك والكرات الثابتة', Kondisyon: 'اللياقة والاسترجاع' },
};

const TRAINING_DESC_ALL: Record<LangCode, Record<TrainingFocus, string>> = {
  tr: {
    Dengeli: 'Tüm hatlar için dengeli gelişim ve standart sakatlık riski.',
    Hücum: 'Forvet, kanat ve 10 numaraların gelişimi ve gol formunu artırır.',
    Savunma: 'Stoper, bek ve ön liberoların gelişim ve savunma direncini artırır.',
    Taktik: 'Tüm kadronun maç içi oyun planı ve duran top verimini güçlendirir.',
    Kondisyon: 'Sakatlık riskini düşürür, sakat oyuncuların iyileşmesini hızlandırır.',
  },
  en: {
    Dengeli: 'Balanced player development across all lines with standard injury risk.',
    Hücum: 'Boosts attackers, wingers and playmakers development and goal form.',
    Savunma: 'Boosts defenders and holding midfielders growth and solidity.',
    Taktik: 'Enhances overall tactical cohesion and set-piece efficiency.',
    Kondisyon: 'Lowers injury risk and accelerates recovery from injuries.',
  },
  es: {
    Dengeli: 'Desarrollo equilibrado en todas las líneas con riesgo estándar de lesión.',
    Hücum: 'Potencia el crecimiento y el acierto goleador de delanteros, extremos y mediapuntas.',
    Savunma: 'Mejora el crecimiento y la solidez de defensas y pivotes.',
    Taktik: 'Refuerza la cohesión táctica y la eficacia a balón parado.',
    Kondisyon: 'Reduce el riesgo de lesión y acelera la recuperación física.',
  },
  pt: {
    Dengeli: 'Evolução equilibrada em todos os setores com risco padrão de lesão.',
    Hücum: 'Aumenta a evolução e o faro de golo de avançados, extremos e médios ofensivos.',
    Savunma: 'Reforça o crescimento e a consistência de defesas e médios defensivos.',
    Taktik: 'Melhora a coesão tática e a eficácia nas bolas paradas.',
    Kondisyon: 'Reduz o risco de lesão e acelera a recuperação física.',
  },
  de: {
    Dengeli: 'Ausgewogene Entwicklung aller Mannschaftsteile bei normalem Verletzungsrisiko.',
    Hücum: 'Fördert Entwicklung und Torform von Stürmern, Flügelspielern und Zehnern.',
    Savunma: 'Stärkt Entwicklung und Stabilität von Abwehrspielern und Sechsern.',
    Taktik: 'Verbessert taktische Abstimmung und Standardsituationen.',
    Kondisyon: 'Senkt das Verletzungsrisiko und beschleunigt die Regeneration.',
  },
  it: {
    Dengeli: 'Crescita equilibrata in tutti i reparti con rischio infortuni standard.',
    Hücum: 'Accelera crescita e vena realizzativa di attaccanti, esterni e trequartisti.',
    Savunma: 'Potenzia crescita e solidità di difensori e mediani.',
    Taktik: 'Migliora l’intesa tattica e l’efficacia sulle palle inattive.',
    Kondisyon: 'Riduce il rischio infortuni e velocizza il recupero.',
  },
  fr: {
    Dengeli: 'Progression équilibrée sur toutes les lignes avec un risque standard de blessure.',
    Hücum: 'Stimule la progression et l’efficacité des attaquants, ailiers et meneurs.',
    Savunma: 'Renforce la progression et la solidité des défenseurs et milieux défensifs.',
    Taktik: 'Améliore la cohésion tactique et les coups de pied arrêtés.',
    Kondisyon: 'Réduit le risque de blessure et accélère la récupération.',
  },
  nl: {
    Dengeli: 'Evenwichtige ontwikkeling over alle linies met normaal blessurerisico.',
    Hücum: 'Versterkt groei en scorend vermogen van aanvallers, buitenspelers en aanvallende middenvelders.',
    Savunma: 'Verbetert groei en verdedigende stabiliteit van verdedigers en controleurs.',
    Taktik: 'Verhoogt tactische samenhang en spelhervattingen.',
    Kondisyon: 'Verlaagt blessurerisico en versnelt herstel.',
  },
  hr: {
    Dengeli: 'Ravnomjeran razvoj svih linija uz standardan rizik od ozljeda.',
    Hücum: 'Potiče napredak i realizaciju napadača, krila i ofenzivnih veznjaka.',
    Savunma: 'Jača napredak i čvrstoću braniča i zadnjih veznih.',
    Taktik: 'Poboljšava taktičku uigranost i prekide.',
    Kondisyon: 'Smanjuje rizik od ozljeda i ubrzava oporavak.',
  },
  no: {
    Dengeli: 'Balansert utvikling i alle ledd med normal skaderisiko.',
    Hücum: 'Øker utvikling og målform for spisser, vinger og offensive midtbanespillere.',
    Savunma: 'Styrker utvikling og defensiv trygghet hos forsvarere og defensive midtbanespillere.',
    Taktik: 'Forbedrer taktisk samhandling og dødballer.',
    Kondisyon: 'Senker skaderisiko og gir raskere restitusjon.',
  },
  da: {
    Dengeli: 'Balanceret udvikling i alle kæder med normal skadesrisiko.',
    Hücum: 'Fremmer udvikling og målform hos angribere, kanter og offensive midtbanespillere.',
    Savunma: 'Styrker udvikling og defensiv stabilitet hos forsvarere og defensive midtbanespillere.',
    Taktik: 'Øger taktisk sammenhæng og dødboldeffektivitet.',
    Kondisyon: 'Sænker skadesrisiko og fremskynder restitution.',
  },
  sv: {
    Dengeli: 'Balanserad utveckling i alla lagdelar med normal skaderisk.',
    Hücum: 'Ökar utveckling och målform för anfallare, yttrar och offensiva mittfältare.',
    Savunma: 'Stärker utveckling och defensiv stabilitet för försvarare och defensiva mittfältare.',
    Taktik: 'Förbättrar taktisk samspelbarhet och fasta situationer.',
    Kondisyon: 'Minskar skaderisk och påskyndar återhämtning.',
  },
  ru: {
    Dengeli: 'Сбалансированное развитие всех линий при стандартном риске травм.',
    Hücum: 'Ускоряет рост и результативность форвардов, флангов и атакующих хавбеков.',
    Savunma: 'Укрепляет развитие и надёжность защитников и опорников.',
    Taktik: 'Повышает тактическую слаженность и розыгрыш стандартов.',
    Kondisyon: 'Снижает риск травм и ускоряет восстановление.',
  },
  uk: {
    Dengeli: 'Збалансований розвиток усіх ліній за стандартного ризику травм.',
    Hücum: 'Прискорює розвиток і результативність нападників, флангів та атакувальних хавбеків.',
    Savunma: 'Підсилює розвиток і надійність захисників та опорників.',
    Taktik: 'Підвищує тактичну зіграність і ефективність стандартів.',
    Kondisyon: 'Знижує ризик травм і пришвидшує відновлення.',
  },
  pl: {
    Dengeli: 'Zrównoważony rozwój wszystkich formacji przy standardowym ryzyku kontuzji.',
    Hücum: 'Wspiera rozwój i skuteczność napastników, skrzydłowych oraz ofensywnych pomocników.',
    Savunma: 'Wzmacnia rozwój i szczelność obrońców oraz defensywnych pomocników.',
    Taktik: 'Poprawia zgranie taktyczne i stałe fragmenty gry.',
    Kondisyon: 'Zmniejsza ryzyko kontuzji i przyspiesza regenerację.',
  },
  el: {
    Dengeli: 'Ισορροπημένη εξέλιξη σε όλες τις γραμμές με τυπικό ρίσκο τραυματισμών.',
    Hücum: 'Ενισχύει την εξέλιξη και την εκτελεστικότητα επιθετικών, εξτρέμ και επιτελικών μέσων.',
    Savunma: 'Βελτιώνει την ανάπτυξη και τη σταθερότητα αμυντικών και αμυντικών χαφ.',
    Taktik: 'Ανεβάζει την τακτική συνοχή και τα στημένα.',
    Kondisyon: 'Μειώνει το ρίσκο τραυματισμών και επιταχύνει την αποκατάσταση.',
  },
  sr: {
    Dengeli: 'Uravnotežen razvoj svih linija uz standardan rizik od povreda.',
    Hücum: 'Podstiče napredak i realizaciju napadača, krila i ofanzivnih veznih.',
    Savunma: 'Jača napredak i čvrstinu defanzivaca i zadnjih veznih.',
    Taktik: 'Unapređuje taktičku uigranost i prekide.',
    Kondisyon: 'Smanjuje rizik od povreda i ubrzava oporavak.',
  },
  cs: {
    Dengeli: 'Vyvážený rozvoj všech řad se standardním rizikem zranění.',
    Hücum: 'Podporuje růst a střeleckou formu útočníků, křídel a ofenzivních záložníků.',
    Savunma: 'Posiluje rozvoj a pevnost obránců i defenzivních záložníků.',
    Taktik: 'Zlepšuje taktickou souhru a standardní situace.',
    Kondisyon: 'Snižuje riziko zranění a urychluje regeneraci.',
  },
  ro: {
    Dengeli: 'Creștere echilibrată pe toate compartimentele și risc standard de accidentare.',
    Hücum: 'Crește progresul și forma de gol pentru atacanți, extreme și mijlocași ofensivi.',
    Savunma: 'Întărește progresul și soliditatea fundașilor și mijlocașilor defensivi.',
    Taktik: 'Îmbunătățește coeziunea tactică și fazele fixe.',
    Kondisyon: 'Reduce riscul de accidentare și grăbește refacerea.',
  },
  ar_ma: {
    Dengeli: 'تطوير متوازن لجميع الخطوط مع مخاطرة إصابة اعتيادية.',
    Hücum: 'يرفع تطور ونجاعة المهاجمين والأجنحة وصناع اللعب.',
    Savunma: 'يقوي تطور وصلابة المدافعين ولاعبي الارتكاز.',
    Taktik: 'يعزز الانسجام التكتيكي والفعالية في الكرات الثابتة.',
    Kondisyon: 'يقلل خطر الإصابات ويسرع الاسترجاع البدني.',
  },
};

const FOOT_LABELS: Record<LangCode, Record<Foot, string>> = {
  tr: { Sağ: 'Sağ', Sol: 'Sol', Çift: 'Çift' },
  en: { Sağ: 'Right', Sol: 'Left', Çift: 'Both' },
  es: { Sağ: 'Der', Sol: 'Izq', Çift: 'Ambos' },
  pt: { Sağ: 'Dir', Sol: 'Esq', Çift: 'Ambos' },
  de: { Sağ: 'Rechts', Sol: 'Links', Çift: 'Beide' },
  it: { Sağ: 'Destro', Sol: 'Sinistro', Çift: 'Ambid.' },
  fr: { Sağ: 'Droit', Sol: 'Gauche', Çift: 'Deux' },
  nl: { Sağ: 'Rechts', Sol: 'Links', Çift: 'Beide' },
  hr: { Sağ: 'Desna', Sol: 'Lijeva', Çift: 'Obje' },
  no: { Sağ: 'Høyre', Sol: 'Venstre', Çift: 'Begge' },
  da: { Sağ: 'Højre', Sol: 'Venstre', Çift: 'Begge' },
  sv: { Sağ: 'Höger', Sol: 'Vänster', Çift: 'Båda' },
  ru: { Sağ: 'Прав', Sol: 'Лев', Çift: 'Обе' },
  uk: { Sağ: 'Прав', Sol: 'Лів', Çift: 'Обидві' },
  pl: { Sağ: 'Prawa', Sol: 'Lewa', Çift: 'Obie' },
  el: { Sağ: 'Δεξί', Sol: 'Αριστ', Çift: 'Και τα 2' },
  sr: { Sağ: 'Desna', Sol: 'Leva', Çift: 'Obe' },
  cs: { Sağ: 'Pravá', Sol: 'Levá', Çift: 'Obě' },
  ro: { Sağ: 'Drept', Sol: 'Stâng', Çift: 'Ambele' },
  ar_ma: { Sağ: 'يمنى', Sol: 'يسرى', Çift: 'القدمان' },
};

const PRESS_LABELS: Record<LangCode, Record<PressLevel, string>> = {
  tr: { Düşük: 'Düşük', Dengeli: 'Dengeli', Yüksek: 'Yüksek' },
  en: { Düşük: 'Low', Dengeli: 'Balanced', Yüksek: 'High' },
  es: { Düşük: 'Baja', Dengeli: 'Media', Yüksek: 'Alta' },
  pt: { Düşük: 'Baixa', Dengeli: 'Média', Yüksek: 'Alta' },
  de: { Düşük: 'Niedrig', Dengeli: 'Mittel', Yüksek: 'Hoch' },
  it: { Düşük: 'Basso', Dengeli: 'Medio', Yüksek: 'Alto' },
  fr: { Düşük: 'Bas', Dengeli: 'Équilibré', Yüksek: 'Haut' },
  nl: { Düşük: 'Laag', Dengeli: 'Gemiddeld', Yüksek: 'Hoog' },
  hr: { Düşük: 'Nizak', Dengeli: 'Srednji', Yüksek: 'Visok' },
  no: { Düşük: 'Lav', Dengeli: 'Balansert', Yüksek: 'Høy' },
  da: { Düşük: 'Lav', Dengeli: 'Balanceret', Yüksek: 'Høj' },
  sv: { Düşük: 'Låg', Dengeli: 'Balanserad', Yüksek: 'Hög' },
  ru: { Düşük: 'Низкий', Dengeli: 'Средний', Yüksek: 'Высокий' },
  uk: { Düşük: 'Низький', Dengeli: 'Середній', Yüksek: 'Високий' },
  pl: { Düşük: 'Niski', Dengeli: 'Średni', Yüksek: 'Wysoki' },
  el: { Düşük: 'Χαμηλή', Dengeli: 'Μέτρια', Yüksek: 'Υψηλή' },
  sr: { Düşük: 'Nizak', Dengeli: 'Srednji', Yüksek: 'Visok' },
  cs: { Düşük: 'Nízký', Dengeli: 'Střední', Yüksek: 'Vysoký' },
  ro: { Düşük: 'Scăzut', Dengeli: 'Echilibrat', Yüksek: 'Ridicat' },
  ar_ma: { Düşük: 'منخفض', Dengeli: 'متوازن', Yüksek: 'عالي' },
};

const COUNTRY_NAMES_BY_LANG: Partial<Record<LangCode, Record<string, string>>> = {
  en: {
    'İngiltere': 'England', 'İspanya': 'Spain', 'Almanya': 'Germany', 'İtalya': 'Italy', 'Fransa': 'France',
    'Portekiz': 'Portugal', 'Hollanda': 'Netherlands', 'Belçika': 'Belgium', 'Türkiye': 'Türkiye', 'İsviçre': 'Switzerland',
    'Hırvatistan': 'Croatia', 'Norveç': 'Norway', 'Danimarka': 'Denmark', 'Avusturya': 'Austria', 'İsveç': 'Sweden',
    'Rusya': 'Russia', 'Ukrayna': 'Ukraine', 'Polonya': 'Poland', 'Yunanistan': 'Greece', 'Sırbistan': 'Serbia',
    'Çekya': 'Czechia', 'Romanya': 'Romania', 'İskoçya': 'Scotland', 'Galler': 'Wales', 'İrlanda': 'Ireland',
    'Macaristan': 'Hungary', 'Slovakya': 'Slovakia', 'Slovenya': 'Slovenia', 'Arnavutluk': 'Albania', 'Gürcistan': 'Georgia',
    'Finlandiya': 'Finland', 'İzlanda': 'Iceland', 'Bosna-Hersek': 'Bosnia & Herz.', 'Bulgaristan': 'Bulgaria', 'Kuzey Makedonya': 'N. Macedonia',
    'Karadağ': 'Montenegro', 'Filistin': 'Palestine', 'Arjantin': 'Argentina', 'Brezilya': 'Brazil', 'Uruguay': 'Uruguay',
    'Kolombiya': 'Colombia', 'Ekvador': 'Ecuador', 'Şili': 'Chile', 'Paraguay': 'Paraguay', 'Peru': 'Peru', 'Venezuela': 'Venezuela',
    'ABD': 'USA', 'Meksika': 'Mexico', 'Kanada': 'Canada', 'Kosta Rika': 'Costa Rica', 'Panama': 'Panama', 'Jamaika': 'Jamaica',
    'Fas': 'Morocco', 'Senegal': 'Senegal', 'Mısır': 'Egypt', 'Nijerya': 'Nigeria', 'Fildişi Sahili': 'Ivory Coast',
    'Cezayir': 'Algeria', 'Tunus': 'Tunisia', 'Kamerun': 'Cameroon', 'Gana': 'Ghana', 'Güney Afrika': 'South Africa', 'Mali': 'Mali',
    'Japonya': 'Japan', 'Güney Kore': 'South Korea', 'Avustralya': 'Australia', 'İran': 'Iran', 'Suudi Arabistan': 'Saudi Arabia',
    'Katar': 'Qatar', 'Özbekistan': 'Uzbekistan', 'Irak': 'Irak', 'Yeni Zelanda': 'New Zealand',
  },
  es: {
    'İngiltere': 'Inglaterra', 'İspanya': 'España', 'Almanya': 'Alemania', 'İtalya': 'Italia', 'Fransa': 'Francia',
    'Portekiz': 'Portugal', 'Hollanda': 'Países Bajos', 'Belçika': 'Bélgica', 'Türkiye': 'Turquía', 'İsviçre': 'Suiza',
    'Hırvatistan': 'Croacia', 'Norveç': 'Noruega', 'Danimarka': 'Dinamarca', 'Avusturya': 'Austria', 'İsveç': 'Suecia',
    'Rusya': 'Rusia', 'Ukrayna': 'Ucrania', 'Polonya': 'Polonia', 'Yunanistan': 'Grecia', 'Sırbistan': 'Serbia',
    'Çekya': 'Chequia', 'Romanya': 'Rumania', 'İskoçya': 'Escocia', 'Galler': 'Gales', 'İrlanda': 'Irlanda',
    'Macaristan': 'Hungría', 'Slovakya': 'Eslovaquia', 'Slovenya': 'Eslovenia', 'Arnavutluk': 'Albania', 'Gürcistan': 'Georgia',
    'Finlandiya': 'Finlandia', 'İzlanda': 'Islandia', 'Bosna-Hersek': 'Bosnia', 'Bulgaristan': 'Bulgaria', 'Kuzey Makedonya': 'Macedonia N.',
    'Karadağ': 'Montenegro', 'Filistin': 'Palestina', 'Arjantin': 'Argentina', 'Brezilya': 'Brasil', 'Uruguay': 'Uruguay',
    'Kolombiya': 'Colombia', 'Ekvador': 'Ecuador', 'Şili': 'Chile', 'Paraguay': 'Paraguay', 'Peru': 'Perú', 'Venezuela': 'Venezuela',
    'ABD': 'EE.UU.', 'Meksika': 'México', 'Kanada': 'Canadá', 'Kosta Rika': 'Costa Rica', 'Panama': 'Panamá', 'Jamaika': 'Jamaica',
    'Fas': 'Marruecos', 'Senegal': 'Senegal', 'Mısır': 'Egipto', 'Nijerya': 'Nigeria', 'Fildişi Sahili': 'Costa de Marfil',
    'Cezayir': 'Argelia', 'Tunus': 'Túnez', 'Kamerun': 'Camerún', 'Gana': 'Ghana', 'Güney Afrika': 'Sudáfrica', 'Mali': 'Malí',
    'Japonya': 'Japón', 'Güney Kore': 'Corea del Sur', 'Avustralya': 'Australia', 'İran': 'Irán', 'Suudi Arabistan': 'Arabia Saudí',
    'Katar': 'Catar', 'Özbekistan': 'Uzbekistán', 'Irak': 'Irak', 'Yeni Zelanda': 'Nueva Zelanda',
  },
  de: {
    'İngiltere': 'England', 'İspanya': 'Spanien', 'Almanya': 'Deutschland', 'İtalya': 'Italien', 'Fransa': 'Frankreich',
    'Portekiz': 'Portugal', 'Hollanda': 'Niederlande', 'Belçika': 'Belgien', 'Türkiye': 'Türkei', 'İsviçre': 'Schweiz',
    'Hırvatistan': 'Kroatien', 'Norveç': 'Norwegen', 'Danimarka': 'Dänemark', 'Avusturya': 'Österreich', 'İsveç': 'Schweden',
    'Rusya': 'Russland', 'Ukrayna': 'Ukraine', 'Polonya': 'Polen', 'Yunanistan': 'Griechenland', 'Sırbistan': 'Serbien',
    'Çekya': 'Tschechien', 'Romanya': 'Rumänien', 'İskoçya': 'Schottland', 'Galler': 'Wales', 'İrlanda': 'Irland',
    'Macaristan': 'Ungarn', 'Slovakya': 'Slowakei', 'Slovenya': 'Slowenien', 'Arnavutluk': 'Albanien', 'Gürcistan': 'Georgien',
    'Finlandiya': 'Finnland', 'İzlanda': 'Island', 'Bosna-Hersek': 'Bosnien & Herz.', 'Bulgaristan': 'Bulgarien', 'Kuzey Makedonya': 'Nordmazedonien',
    'Karadağ': 'Montenegro', 'Filistin': 'Palästina', 'Arjantin': 'Argentinien', 'Brezilya': 'Brasilien', 'Uruguay': 'Uruguay',
    'Kolombiya': 'Kolumbien', 'Ekvador': 'Ecuador', 'Şili': 'Chile', 'Paraguay': 'Paraguay', 'Peru': 'Peru', 'Venezuela': 'Venezuela',
    'ABD': 'USA', 'Meksika': 'Mexiko', 'Kanada': 'Kanada', 'Kosta Rika': 'Costa Rica', 'Panama': 'Panama', 'Jamaika': 'Jamaika',
    'Fas': 'Marokko', 'Senegal': 'Senegal', 'Mısır': 'Ägypten', 'Nijerya': 'Nigeria', 'Fildişi Sahili': 'Elfenbeinküste',
    'Cezayir': 'Algerien', 'Tunus': 'Tunesien', 'Kamerun': 'Kamerun', 'Gana': 'Ghana', 'Güney Afrika': 'Südafrika', 'Mali': 'Mali',
    'Japonya': 'Japan', 'Güney Kore': 'Südkorea', 'Avustralya': 'Australien', 'İran': 'Iran', 'Suudi Arabistan': 'Saudi-Arabien',
    'Katar': 'Katar', 'Özbekistan': 'Usbekistan', 'Irak': 'Irak', 'Yeni Zelanda': 'Neuseeland',
  },
  it: {
    'İngiltere': 'Inghilterra', 'İspanya': 'Spagna', 'Almanya': 'Germania', 'İtalya': 'Italia', 'Fransa': 'Francia',
    'Portekiz': 'Portogallo', 'Hollanda': 'Paesi Bassi', 'Belçika': 'Belgio', 'Türkiye': 'Turchia', 'İsviçre': 'Svizzera',
    'Hırvatistan': 'Croazia', 'Norveç': 'Norvegia', 'Danimarka': 'Danimarca', 'Avusturya': 'Austria', 'İsveç': 'Svezia',
    'Rusya': 'Russia', 'Ukrayna': 'Ucraina', 'Polonya': 'Polonia', 'Yunanistan': 'Grecia', 'Sırbistan': 'Serbia',
    'Çekya': 'Cechia', 'Romanya': 'Romania', 'İskoçya': 'Scozia', 'Galler': 'Galles', 'İrlanda': 'Irlanda',
    'Macaristan': 'Ungheria', 'Slovakya': 'Slovacchia', 'Slovenya': 'Slovenia', 'Arnavutluk': 'Albania', 'Gürcistan': 'Georgia',
    'Finlandiya': 'Finlandia', 'İzlanda': 'Islanda', 'Filistin': 'Palestina', 'Arjantin': 'Argentina', 'Brezilya': 'Brasile',
    'Uruguay': 'Uruguay', 'Kolombiya': 'Colombia', 'Ekvador': 'Ecuador', 'Şili': 'Cile', 'Paraguay': 'Paraguay',
    'ABD': 'USA', 'Meksika': 'Messico', 'Kanada': 'Canada', 'Fas': 'Marocco', 'Senegal': 'Senegal', 'Mısır': 'Egitto',
    'Nijerya': 'Nigeria', 'Japonya': 'Giappone', 'Güney Kore': 'Corea del Sud', 'Avustralya': 'Australia', 'Yeni Zelanda': 'Nuova Zelanda',
  },
  fr: {
    'İngiltere': 'Angleterre', 'İspanya': 'Espagne', 'Almanya': 'Allemagne', 'İtalya': 'Italie', 'Fransa': 'France',
    'Portekiz': 'Portugal', 'Hollanda': 'Pays-Bas', 'Belçika': 'Belgique', 'Türkiye': 'Turquie', 'İsviçre': 'Suisse',
    'Hırvatistan': 'Croatie', 'Norveç': 'Norvège', 'Danimarka': 'Danemark', 'Avusturya': 'Autriche', 'İsveç': 'Suède',
    'Rusya': 'Russie', 'Ukrayna': 'Ukraine', 'Polonya': 'Pologne', 'Yunanistan': 'Grèce', 'Sırbistan': 'Serbie',
    'Çekya': 'Tchéquie', 'Romanya': 'Roumanie', 'İskoçya': 'Écosse', 'Galler': 'Pays de Galles', 'İrlanda': 'Irlande',
    'Macaristan': 'Hongrie', 'Slovakya': 'Slovaquie', 'Slovenya': 'Slovénie', 'Arnavutluk': 'Albanie', 'Gürcistan': 'Géorgie',
    'Finlandiya': 'Finlande', 'İzlanda': 'Islande', 'Filistin': 'Palestine', 'Arjantin': 'Argentine', 'Brezilya': 'Brésil',
    'Uruguay': 'Uruguay', 'Kolombiya': 'Colombie', 'Ekvador': 'Équateur', 'Şili': 'Chili', 'Paraguay': 'Paraguay',
    'ABD': 'États-Unis', 'Meksika': 'Mexique', 'Kanada': 'Canada', 'Fas': 'Maroc', 'Senegal': 'Sénégal', 'Mısır': 'Égypte',
    'Nijerya': 'Nigeria', 'Fildişi Sahili': 'Côte d’Ivoire', 'Cezayir': 'Algérie', 'Tunus': 'Tunisie', 'Kamerun': 'Cameroun',
    'Japonya': 'Japon', 'Güney Kore': 'Corée du Sud', 'Avustralya': 'Australie', 'Yeni Zelanda': 'Nouvelle-Zélande',
  },
  pt: {
    'İngiltere': 'Inglaterra', 'İspanya': 'Espanha', 'Almanya': 'Alemanha', 'İtalya': 'Itália', 'Fransa': 'França',
    'Portekiz': 'Portugal', 'Hollanda': 'Países Baixos', 'Belçika': 'Bélgica', 'Türkiye': 'Turquia', 'İsviçre': 'Suíça',
    'Hırvatistan': 'Croácia', 'Norveç': 'Noruega', 'Danimarka': 'Dinamarca', 'Avusturya': 'Áustria', 'İsveç': 'Suécia',
    'Rusya': 'Rússia', 'Ukrayna': 'Ucrânia', 'Polonya': 'Polónia', 'Yunanistan': 'Grécia', 'Sırbistan': 'Sérvia',
    'Çekya': 'Chéquia', 'Romanya': 'Roménia', 'İskoçya': 'Escócia', 'Galler': 'País de Gales', 'İrlanda': 'Irlanda',
    'Macaristan': 'Hungria', 'Filistin': 'Palestina', 'Arjantin': 'Argentina', 'Brezilya': 'Brasil', 'Uruguay': 'Uruguai',
    'Kolombiya': 'Colômbia', 'Ekvador': 'Equador', 'Şili': 'Chile', 'Paraguay': 'Paraguai', 'ABD': 'EUA',
    'Meksika': 'México', 'Kanada': 'Canadá', 'Fas': 'Marrocos', 'Senegal': 'Senegal', 'Mısır': 'Egito',
    'Nijerya': 'Nigéria', 'Japonya': 'Japão', 'Güney Kore': 'Coreia do Sul', 'Avustralya': 'Austrália', 'Yeni Zelanda': 'Nova Zelândia',
  },
  ro: {
    'İngiltere': 'Anglia', 'İspanya': 'Spania', 'Almanya': 'Germania', 'İtalya': 'Italia', 'Fransa': 'Franța',
    'Portekiz': 'Portugalia', 'Hollanda': 'Țările de Jos', 'Belçika': 'Belgia', 'Türkiye': 'Turcia', 'İsviçre': 'Elveția',
    'Hırvatistan': 'Croația', 'Norveç': 'Norvegia', 'Danimarka': 'Danemarca', 'Avusturya': 'Austria', 'İsveç': 'Suedia',
    'Rusya': 'Rusia', 'Ukrayna': 'Ucraina', 'Polonya': 'Polonia', 'Yunanistan': 'Grecia', 'Sırbistan': 'Serbia',
    'Çekya': 'Cehia', 'Romanya': 'România', 'İskoçya': 'Scoția', 'Galler': 'Țara Galilor', 'İrlanda': 'Irlanda',
    'Macaristan': 'Ungaria', 'Slovakya': 'Slovacia', 'Slovenya': 'Slovenia', 'Arnavutluk': 'Albania', 'Gürcistan': 'Georgia',
    'Finlandiya': 'Finlanda', 'İzlanda': 'Islanda', 'Bosna-Hersek': 'Bosnia și Herțegovina', 'Bulgaristan': 'Bulgaria', 'Kuzey Makedonya': 'Macedonia de Nord',
    'Karadağ': 'Muntenegru', 'Filistin': 'Palestina', 'Arjantin': 'Argentina', 'Brezilya': 'Brazilia', 'Uruguay': 'Uruguay',
    'Kolombiya': 'Columbia', 'Ekvador': 'Ecuador', 'Şili': 'Chile', 'Paraguay': 'Paraguay', 'Peru': 'Peru', 'Venezuela': 'Venezuela',
    'ABD': 'SUA', 'Meksika': 'Mexic', 'Kanada': 'Canada', 'Fas': 'Maroc', 'Senegal': 'Senegal', 'Mısır': 'Egipt',
    'Nijerya': 'Nigeria', 'Japonya': 'Japonia', 'Güney Kore': 'Coreea de Sud', 'Avustralya': 'Australia', 'Yeni Zelanda': 'Noua Zeelandă',
  },
  ar_ma: {
    'İngiltere': 'إنجلترا', 'İspanya': 'إسبانيا', 'Almanya': 'ألمانيا', 'İtalya': 'إيطاليا', 'Fransa': 'فرنسا',
    'Portekiz': 'البرتغال', 'Hollanda': 'هولندا', 'Belçika': 'بلجيكا', 'Türkiye': 'تركيا', 'İsviçre': 'سويسرا',
    'Hırvatistan': 'كرواتيا', 'Norveç': 'النرويج', 'Danimarka': 'الدنمارك', 'Avusturya': 'النمسا', 'İsveç': 'السويد',
    'Rusya': 'روسيا', 'Ukrayna': 'أوكرانيا', 'Polonya': 'بولندا', 'Yunanistan': 'اليونان', 'Sırbistan': 'صربيا',
    'Çekya': 'التشيك', 'Romanya': 'رومانيا', 'İskoçya': 'اسكتلندا', 'Filistin': 'فلسطين', 'Arjantin': 'الأرجنتين', 'Brezilya': 'البرازيل', 'Fas': 'المغرب',
    'Uruguay': 'أوروغواي', 'Kolombiya': 'كولومبيا', 'Meksika': 'المكسيك', 'ABD': 'أمريكا', 'Japonya': 'اليابان',
    'Güney Kore': 'كوريا الجنوبية', 'Senegal': 'السنغال', 'Mısır': 'مصر', 'Nijerya': 'نيجيريا', 'Cezayir': 'الجزائر',
    'Tunus': 'تونس', 'Suudi Arabistan': 'السعودية', 'Katar': 'قطر', 'Irak': 'العراق', 'Avustralya': 'أستراليا',
  },
};

function tCountryName(lang: LangCode, trCountry: string): string {
  if (lang === 'tr') return trCountry;
  return COUNTRY_NAMES_BY_LANG[lang]?.[trCountry] || COUNTRY_NAMES_BY_LANG.en?.[trCountry] || trCountry;
}

const LEAGUE_SUFFIX_I18N: Record<LangCode, { top: string; div2: string; cup: string; superLig: string; tff1: string; champ: string }> = {
  tr: { top: 'Üst Ligi', div2: '2. Ligi', cup: 'Kupası', superLig: 'Türkiye Süper Ligi', tff1: 'Türkiye 1. Lig', champ: 'İngiltere 2. Lig' },
  en: { top: 'Premier Division', div2: '2nd Division', cup: 'National Cup', superLig: 'Turkish Super League', tff1: 'Turkish 1st League', champ: 'English 2nd Division' },
  es: { top: 'Primera División', div2: 'Segunda División', cup: 'Copa Nacional', superLig: 'Superliga Turca', tff1: '1.ª Liga Turca', champ: '2.ª División Inglesa' },
  pt: { top: 'Primeira Liga', div2: 'Segunda Liga', cup: 'Taça Nacional', superLig: 'Superliga Turca', tff1: '1.ª Liga Turca', champ: '2.ª Divisão Inglesa' },
  de: { top: '1. Liga', div2: '2. Liga', cup: 'Pokal', superLig: 'Türkische Süper Lig', tff1: 'Türkische 1. Liga', champ: 'Englische 2. Liga' },
  it: { top: 'Serie A', div2: 'Serie B', cup: 'Coppa Nazionale', superLig: 'Süper Lig Turca', tff1: '1. Lega Turca', champ: '2. Divisione Inglese' },
  fr: { top: 'Ligue 1', div2: 'Ligue 2', cup: 'Coupe Nationale', superLig: 'Süper Lig Turque', tff1: '1re Ligue Turque', champ: '2e Division Anglaise' },
  nl: { top: 'Eredivisie', div2: '2e Divisie', cup: 'Beker', superLig: 'Turkse Süper Lig', tff1: 'Turkse 1e Divisie', champ: 'Engelse 2e Divisie' },
  hr: { top: '1. Liga', div2: '2. Liga', cup: 'Kup', superLig: 'Turska Süper Lig', tff1: 'Turska 1. Liga', champ: 'Engleska 2. Liga' },
  no: { top: 'Eliteserien', div2: '2. Divisjon', cup: 'Cup', superLig: 'Tyrkisk Süper Lig', tff1: 'Tyrkisk 1. Liga', champ: 'Engelsk 2. Divisjon' },
  da: { top: '1. Division', div2: '2. Division', cup: 'Pokal', superLig: 'Tyrkisk Süper Lig', tff1: 'Tyrkisk 1. Liga', champ: 'Engelsk 2. Division' },
  sv: { top: 'Högstaligan', div2: 'Division 2', cup: 'Cup', superLig: 'Turkiska Süper Lig', tff1: 'Turkiska 1. Ligan', champ: 'Engelska 2. Ligan' },
  ru: { top: 'Высшая Лига', div2: '2-я Лига', cup: 'Кубок', superLig: 'Суперлига Турции', tff1: '1-я Лига Турции', champ: '2-я Лига Англии' },
  uk: { top: 'Вища Ліга', div2: '2-га Ліга', cup: 'Кубок', superLig: 'Суперліга Туреччини', tff1: '1-ша Ліга Туреччини', champ: '2-га Ліга Англії' },
  pl: { top: 'Ekstraklasa', div2: '2. Liga', cup: 'Puchar', superLig: 'Turecka Süper Lig', tff1: 'Turecka 1. Liga', champ: 'Angielska 2. Liga' },
  el: { top: 'Α΄ Κατηγορία', div2: 'Β΄ Κατηγορία', cup: 'Κύπελλο', superLig: 'Τουρκική Süper Lig', tff1: 'Τουρκική 1η Λίγκα', champ: 'Αγγλική 2η Λίγκα' },
  sr: { top: 'Prva Liga', div2: 'Druga Liga', cup: 'Kup', superLig: 'Turska Süper Lig', tff1: 'Turska 1. Liga', champ: 'Engleska 2. Liga' },
  cs: { top: '1. Liga', div2: '2. Liga', cup: 'Pohár', superLig: 'Turecká Süper Lig', tff1: 'Turecká 1. Liga', champ: 'Anglická 2. Liga' },
  ro: { top: 'Liga 1', div2: 'Liga 2', cup: 'Cupa', superLig: 'Süper Lig Turcia', tff1: 'Liga 1 Turcia', champ: 'Liga 2 Anglia' },
  ar_ma: { top: 'الدوري الممتاز', div2: 'دوري الدرجة الثانية', cup: 'الكأس الوطنية', superLig: 'الدوري التركي الممتاز', tff1: 'دوري الدرجة الأولى التركي', champ: 'دوري الدرجة الثانية الإنجليزي' },
};

function tLeagueName(lang: LangCode, league: League): string {
  if (lang === 'tr') return league.name;
  const sfx = LEAGUE_SUFFIX_I18N[lang] || LEAGUE_SUFFIX_I18N.en;
  if (league.id === 'superlig') return sfx.superLig;
  if (league.id === 'tff1lig') return sfx.tff1;
  if (league.id === 'championship') return sfx.champ;
  const c = tCountryName(lang, league.country);
  return league.isSecondDiv ? `${c} ${sfx.div2}` : `${c} ${sfx.top}`;
}

function tLeagueCupName(lang: LangCode, league: League): string {
  if (lang === 'tr') return league.cupName;
  const sfx = LEAGUE_SUFFIX_I18N[lang] || LEAGUE_SUFFIX_I18N.en;
  return `${tCountryName(lang, league.country)} ${sfx.cup}`;
}

const EURO_CUP_I18N: Record<LangCode, Record<CupType, { name: string; short: string }>> = {
  tr: { UCL: { name: 'Kıta Şampiyonlar Kupası', short: 'ŞK' }, UEL: { name: 'Kıta Avrupa Kupası', short: 'AK' }, UECL: { name: 'Kıta Gelişim Kupası', short: 'GK' } },
  en: { UCL: { name: 'Continental Champions Cup', short: 'CC' }, UEL: { name: 'Continental Europa Cup', short: 'EC' }, UECL: { name: 'Continental Conference Cup', short: 'CFC' } },
  es: { UCL: { name: 'Copa de Campeones', short: 'CC' }, UEL: { name: 'Copa Europa', short: 'CE' }, UECL: { name: 'Copa Conferencia', short: 'CFC' } },
  pt: { UCL: { name: 'Taça dos Campeões', short: 'CC' }, UEL: { name: 'Taça Europa', short: 'CE' }, UECL: { name: 'Taça Conferência', short: 'CFC' } },
  de: { UCL: { name: 'Champions-Pokal', short: 'CL' }, UEL: { name: 'Europa-Pokal', short: 'EL' }, UECL: { name: 'Conference-Pokal', short: 'ECL' } },
  it: { UCL: { name: 'Coppa dei Campioni', short: 'CL' }, UEL: { name: 'Coppa Europa', short: 'EL' }, UECL: { name: 'Coppa Conference', short: 'ECL' } },
  fr: { UCL: { name: 'Coupe des Champions', short: 'CL' }, UEL: { name: 'Coupe Europa', short: 'EL' }, UECL: { name: 'Coupe Conférence', short: 'ECL' } },
  nl: { UCL: { name: 'Champions Cup', short: 'CL' }, UEL: { name: 'Europa Cup', short: 'EL' }, UECL: { name: 'Conference Cup', short: 'ECL' } },
  hr: { UCL: { name: 'Kup Prvaka', short: 'KP' }, UEL: { name: 'Europski Kup', short: 'EK' }, UECL: { name: 'Konferencijski Kup', short: 'KK' } },
  no: { UCL: { name: 'Mestercupen', short: 'MC' }, UEL: { name: 'Europacupen', short: 'EC' }, UECL: { name: 'Konferanse Cup', short: 'KC' } },
  da: { UCL: { name: 'Mesterpokalen', short: 'MP' }, UEL: { name: 'Europapokalen', short: 'EP' }, UECL: { name: 'Konferencepokalen', short: 'KP' } },
  sv: { UCL: { name: 'Mästarligan', short: 'ML' }, UEL: { name: 'Europaligan', short: 'EL' }, UECL: { name: 'Konferensligan', short: 'KL' } },
  ru: { UCL: { name: 'Кубок Чемпионов', short: 'ЛЧ' }, UEL: { name: 'Кубок Европы', short: 'ЛЕ' }, UECL: { name: 'Кубок Конференций', short: 'ЛК' } },
  uk: { UCL: { name: 'Кубок Чемпіонів', short: 'ЛЧ' }, UEL: { name: 'Кубок Європи', short: 'ЛЄ' }, UECL: { name: 'Кубок Конференцій', short: 'ЛК' } },
  pl: { UCL: { name: 'Puchar Mistrzów', short: 'LM' }, UEL: { name: 'Puchar Europy', short: 'LE' }, UECL: { name: 'Puchar Konferencji', short: 'LK' } },
  el: { UCL: { name: 'Κύπελλο Πρωταθλητών', short: 'CL' }, UEL: { name: 'Κύπελλο Ευρώπης', short: 'EL' }, UECL: { name: 'Κύπελλο Κόνφερενς', short: 'ECL' } },
  sr: { UCL: { name: 'Kup Šampiona', short: 'KŠ' }, UEL: { name: 'Evropski Kup', short: 'EK' }, UECL: { name: 'Kup Konferencije', short: 'KK' } },
  cs: { UCL: { name: 'Pohár Mistrů', short: 'PM' }, UEL: { name: 'Evropský Pohár', short: 'EP' }, UECL: { name: 'Konferenční Pohár', short: 'KP' } },
  ro: { UCL: { name: 'Cupa Campionilor', short: 'CC' }, UEL: { name: 'Cupa Europei', short: 'CE' }, UECL: { name: 'Cupa Conferinței', short: 'CCF' } },
  ar_ma: { UCL: { name: 'كأس الأبطال القارية', short: 'أبطال' }, UEL: { name: 'كأس أوروبا القارية', short: 'أوروبا' }, UECL: { name: 'كأس المؤتمر القارية', short: 'مؤتمر' } },
};

function tCupName(lang: LangCode, cup: CupType): string {
  return EURO_CUP_I18N[lang]?.[cup]?.name || EURO_CUP_I18N.en[cup].name;
}
function tCupShort(lang: LangCode, cup: CupType): string {
  return EURO_CUP_I18N[lang]?.[cup]?.short || EURO_CUP_I18N.en[cup].short;
}

const SET_PIECE_LABELS_ALL: Record<LangCode, Record<SetPieceRole, string>> = {
  tr: { captain: 'Takım Kaptanı', penalty: 'Penaltı (1-5)', rightCorner: 'Sağ Korner', leftCorner: 'Sol Korner', shortFreeKick: 'Kısa Serbest Vuruş', longFreeKick: 'Uzun Serbest Vuruş' },
  en: { captain: 'Team Captain', penalty: 'Penalties (1-5)', rightCorner: 'Right Corner', leftCorner: 'Left Corner', shortFreeKick: 'Short Free Kick', longFreeKick: 'Long Free Kick' },
  es: { captain: 'Capitán', penalty: 'Penales (1-5)', rightCorner: 'Córner Derecho', leftCorner: 'Córner Izquierdo', shortFreeKick: 'Tiro Libre Corto', longFreeKick: 'Tiro Libre Largo' },
  pt: { captain: 'Capitão', penalty: 'Penáltis (1-5)', rightCorner: 'Canto Direito', leftCorner: 'Canto Esquerdo', shortFreeKick: 'Livre Curto', longFreeKick: 'Livre Longo' },
  de: { captain: 'Kapitän', penalty: 'Elfmeter (1-5)', rightCorner: 'Ecke Rechts', leftCorner: 'Ecke Links', shortFreeKick: 'Kurzer Freistoß', longFreeKick: 'Langer Freistoß' },
  it: { captain: 'Capitano', penalty: 'Rigori (1-5)', rightCorner: 'Angolo Destro', leftCorner: 'Angolo Sinistro', shortFreeKick: 'Punizione Corta', longFreeKick: 'Punizione Lunga' },
  fr: { captain: 'Capitaine', penalty: 'Penalties (1-5)', rightCorner: 'Corner Droit', leftCorner: 'Corner Gauche', shortFreeKick: 'Coup Franc Court', longFreeKick: 'Coup Franc Long' },
  nl: { captain: 'Aanvoerder', penalty: 'Strafschoppen (1-5)', rightCorner: 'Hoekschop Rechts', leftCorner: 'Hoekschop Links', shortFreeKick: 'Korte Vrije Trap', longFreeKick: 'Lange Vrije Trap' },
  hr: { captain: 'Kapetan', penalty: 'Penali (1-5)', rightCorner: 'Desni Korner', leftCorner: 'Lijevi Korner', shortFreeKick: 'Kratki Slobodnjak', longFreeKick: 'Dugi Slobodnjak' },
  no: { captain: 'Kaptein', penalty: 'Straffer (1-5)', rightCorner: 'Høyre Corner', leftCorner: 'Venstre Corner', shortFreeKick: 'Kort Frispark', longFreeKick: 'Langt Frispark' },
  da: { captain: 'Anfører', penalty: 'Straffespark (1-5)', rightCorner: 'Højre Hjørne', leftCorner: 'Venstre Hjørne', shortFreeKick: 'Kort Frispark', longFreeKick: 'Langt Frispark' },
  sv: { captain: 'Lagkapten', penalty: 'Straffar (1-5)', rightCorner: 'Höger Hörna', leftCorner: 'Vänster Hörna', shortFreeKick: 'Kort Frispark', longFreeKick: 'Lång Frispark' },
  ru: { captain: 'Капитан', penalty: 'Пенальти (1-5)', rightCorner: 'Правый угловой', leftCorner: 'Левый угловой', shortFreeKick: 'Ближний штрафной', longFreeKick: 'Дальний штрафной' },
  uk: { captain: 'Капітан', penalty: 'Пенальті (1-5)', rightCorner: 'Правий кутовий', leftCorner: 'Лівий кутовий', shortFreeKick: 'Ближній штрафний', longFreeKick: 'Дальній штрафний' },
  pl: { captain: 'Kapitan', penalty: 'Rzuty Karne (1-5)', rightCorner: 'Prawy Rożny', leftCorner: 'Lewy Rożny', shortFreeKick: 'Krótki Wolny', longFreeKick: 'Długi Wolny' },
  el: { captain: 'Αρχηγός', penalty: 'Πέναλτι (1-5)', rightCorner: 'Δεξί Κόρνερ', leftCorner: 'Αριστερό Κόρνερ', shortFreeKick: 'Κοντινό Φάουλ', longFreeKick: 'Μακρινό Φάουλ' },
  sr: { captain: 'Kapiten', penalty: 'Penali (1-5)', rightCorner: 'Desni Korner', leftCorner: 'Levi Korner', shortFreeKick: 'Kratak Slobodnjak', longFreeKick: 'Dug Slobodnjak' },
  cs: { captain: 'Kapitán', penalty: 'Penalty (1-5)', rightCorner: 'Pravý Roh', leftCorner: 'Levý Roh', shortFreeKick: 'Krátký Přímák', longFreeKick: 'Dlouhý Přímák' },
  ro: { captain: 'Căpitan', penalty: 'Penalty-uri (1-5)', rightCorner: 'Corner Dreapta', leftCorner: 'Corner Stânga', shortFreeKick: 'Lovitură Scurtă', longFreeKick: 'Lovitură Lungă' },
  ar_ma: { captain: 'قائد الفريق', penalty: 'ركلات الجزاء (1-5)', rightCorner: 'ركنية يمنى', leftCorner: 'ركنية يسرى', shortFreeKick: 'ركلة حرة قريبة', longFreeKick: 'ركلة حرة بعيدة' },
};

const SET_PIECE_HINTS_CORE: Record<LangCode, Record<SetPieceRole, string>> = {
  tr: {
    captain: 'Sahada olan ilk sıradaki oyuncu kaptanlık bandını takar ve takım direncini artırır.',
    penalty: 'Sıralı 5 penaltıcı: ilk sıradaki oyuncu sahada değilse sıradaki penaltıyı kullanır.',
    rightCorner: 'Sağ kanattan kornerleri sahadaki ilk uygun tercih kullanır.',
    leftCorner: 'Sol kanattan kornerleri sahadaki ilk uygun tercih kullanır.',
    shortFreeKick: 'Ceza sahası çevresi şut/pas serbest vuruşları için öncelik sırası.',
    longFreeKick: 'Uzun orta/duran top serbest vuruşları için öncelik sırası.',
  },
  en: {
    captain: 'The highest-priority starter on the pitch wears the armband and boosts resilience.',
    penalty: 'Ordered 5 takers: if #1 is off the pitch, the next available player steps up.',
    rightCorner: 'First available player on the pitch takes right-side corners.',
    leftCorner: 'First available player on the pitch takes left-side corners.',
    shortFreeKick: 'Priority order for direct shots and short free kicks near the box.',
    longFreeKick: 'Priority order for deep free kicks and aerial deliveries.',
  },
  es: {
    captain: 'El primero en el campo lleva el brazalete y refuerza al equipo.',
    penalty: 'Orden de 5 lanzadores para penales.',
    rightCorner: 'Prioridad para córners desde la derecha.',
    leftCorner: 'Prioridad para córners desde la izquierda.',
    shortFreeKick: 'Prioridad para tiros libres cercanos al área.',
    longFreeKick: 'Prioridad para centros largos a balón parado.',
  },
  pt: {
    captain: 'O primeiro jogador em campo usa a braçadeira e lidera a equipa.',
    penalty: 'Ordem de 5 batedores para penáltis.',
    rightCorner: 'Prioridade para cantos do lado direito.',
    leftCorner: 'Prioridade para cantos do lado esquerdo.',
    shortFreeKick: 'Prioridade para livres diretos perto da área.',
    longFreeKick: 'Prioridade para livres longos e cruzamentos.',
  },
  de: {
    captain: 'Der erste Spieler auf dem Feld trägt die Kapitänsbinde.',
    penalty: 'Reihenfolge der 5 Elfmeterschützen.',
    rightCorner: 'Priorität für Eckbälle von rechts.',
    leftCorner: 'Priorität für Eckbälle von links.',
    shortFreeKick: 'Priorität für direkte Freistöße nahe dem Strafraum.',
    longFreeKick: 'Priorität für weite Freistoßflanken.',
  },
  fr: {
    captain: 'Le premier joueur sur le terrain porte le brassard.',
    penalty: 'Ordre des 5 tireurs de penalty.',
    rightCorner: 'Priorité pour les corners côté droit.',
    leftCorner: 'Priorité pour les corners côté gauche.',
    shortFreeKick: 'Priorité pour les coups francs directs.',
    longFreeKick: 'Priorité pour les coups francs longs.',
  },
  it: {
    captain: 'Il primo giocatore in campo indossa la fascia da capitano.',
    penalty: 'Ordine dei 5 rigoristi designati.',
    rightCorner: 'Priorità per i calci d’angolo da destra.',
    leftCorner: 'Priorità per i calci d’angolo da sinistra.',
    shortFreeKick: 'Priorità per le punizioni dirette.',
    longFreeKick: 'Priorità per le punizioni lunghe.',
  },
  nl: {
    captain: 'De eerste speler op het veld draagt de aanvoerdersband.',
    penalty: 'Volgorde van 5 strafschopnemers.',
    rightCorner: 'Prioriteit voor hoekschoppen vanaf rechts.',
    leftCorner: 'Prioriteit voor hoekschoppen vanaf links.',
    shortFreeKick: 'Prioriteit voor directe vrije trappen rond het strafschopgebied.',
    longFreeKick: 'Prioriteit voor lange vrije trappen en voorzetten.',
  },
  hr: {
    captain: 'Prvi igrač na terenu nosi kapetansku vrpcu.',
    penalty: 'Redoslijed od 5 izvođača penala.',
    rightCorner: 'Prioritet za kornere s desne strane.',
    leftCorner: 'Prioritet za kornere s lijeve strane.',
    shortFreeKick: 'Prioritet za izravne slobodne udarce.',
    longFreeKick: 'Prioritet za duge slobodne udarce i ubačaje.',
  },
  no: {
    captain: 'Første spiller på banen bærer kapteinsbindet.',
    penalty: 'Rekkefølge for 5 straffeskyttere.',
    rightCorner: 'Prioritet for hjørnespark fra høyre.',
    leftCorner: 'Prioritet for hjørnespark fra venstre.',
    shortFreeKick: 'Prioritet for direkte frispark.',
    longFreeKick: 'Prioritet for lange frispark og innlegg.',
  },
  da: {
    captain: 'Første spiller på banen bærer anførerbindet.',
    penalty: 'Rækkefølge for 5 straffesparksskytter.',
    rightCorner: 'Prioritet for hjørnespark fra højre.',
    leftCorner: 'Prioritet for hjørnespark fra venstre.',
    shortFreeKick: 'Prioritet for direkte frispark.',
    longFreeKick: 'Prioritet for lange frispark og indlæg.',
  },
  sv: {
    captain: 'Första spelare på planen bär kaptensbindeln.',
    penalty: 'Turordning för 5 straffskyttar.',
    rightCorner: 'Prioritet för hörnor från höger.',
    leftCorner: 'Prioritet för hörnor från vänster.',
    shortFreeKick: 'Prioritet för direkta frisparkar.',
    longFreeKick: 'Prioritet för långa frisparkar och inlägg.',
  },
  ru: {
    captain: 'Первый игрок на поле носит капитанскую повязку.',
    penalty: 'Порядок из 5 пенальтистов.',
    rightCorner: 'Приоритет подачи угловых справа.',
    leftCorner: 'Приоритет подачи угловых слева.',
    shortFreeKick: 'Приоритет прямых штрафных ударов.',
    longFreeKick: 'Приоритет дальних штрафных и навесов.',
  },
  uk: {
    captain: 'Перший гравець на полі носить капітанську повʼязку.',
    penalty: 'Порядок із 5 пенальтистів.',
    rightCorner: 'Пріоритет подачі кутових праворуч.',
    leftCorner: 'Пріоритет подачі кутових ліворуч.',
    shortFreeKick: 'Пріоритет прямих штрафних ударів.',
    longFreeKick: 'Пріоритет дальніх штрафних і навісів.',
  },
  pl: {
    captain: 'Pierwszy zawodnik na boisku nosi opaskę kapitana.',
    penalty: 'Kolejność 5 wykonawców rzutów karnych.',
    rightCorner: 'Priorytet dla rzutów rożnych z prawej strony.',
    leftCorner: 'Priorytet dla rzutów rożnych z lewej strony.',
    shortFreeKick: 'Priorytet dla bezpośrednich rzutów wolnych.',
    longFreeKick: 'Priorytet dla długich rzutów wolnych i dośrodkowań.',
  },
  el: {
    captain: 'Ο πρώτος παίκτης στο γήπεδο φορά το περιβραχιόνιο.',
    penalty: 'Σειρά 5 εκτελεστών πέναλτι.',
    rightCorner: 'Προτεραιότητα για κόρνερ από δεξιά.',
    leftCorner: 'Προτεραιότητα για κόρνερ από αριστερά.',
    shortFreeKick: 'Προτεραιότητα για απευθείας εκτελέσεις φάουλ.',
    longFreeKick: 'Προτεραιότητα για μακρινά φάουλ και σέντρες.',
  },
  sr: {
    captain: 'Prvi igrač na terenu nosi kapitensku traku.',
    penalty: 'Redosled od 5 izvođača penala.',
    rightCorner: 'Prioritet za kornere sa desne strane.',
    leftCorner: 'Prioritet za kornere sa leve strane.',
    shortFreeKick: 'Prioritet za direktne slobodne udarce.',
    longFreeKick: 'Prioritet za duge slobodne udarce i centaršuteve.',
  },
  cs: {
    captain: 'První hráč na hřišti nosí kapitánskou pásku.',
    penalty: 'Pořadí 5 exekutorů penalt.',
    rightCorner: 'Priorita pro rohy zprava.',
    leftCorner: 'Priorita pro rohy zleva.',
    shortFreeKick: 'Priorita pro přímé volné kopy.',
    longFreeKick: 'Priorita pro dlouhé volné kopy a centry.',
  },
  ro: {
    captain: 'Primul jucător aflat pe teren poartă banderola de căpitan.',
    penalty: 'Ordinea celor 5 executanți de penalty.',
    rightCorner: 'Prioritate pentru cornerele de pe dreapta.',
    leftCorner: 'Prioritate pentru cornerele de pe stânga.',
    shortFreeKick: 'Prioritate pentru loviturile libere directe.',
    longFreeKick: 'Prioritate pentru loviturile libere lungi și centrări.',
  },
  ar_ma: {
    captain: 'أول لاعب على أرض الملعب يحمل شارة القيادة.',
    penalty: 'ترتيب 5 منفذين لركلات الجزاء حسب الأولوية.',
    rightCorner: 'أولوية تنفيذ الركنيات من الجهة اليمنى.',
    leftCorner: 'أولوية تنفيذ الركنيات من الجهة اليسرى.',
    shortFreeKick: 'أولوية الركلات الحرة المباشرة قرب منطقة الجزاء.',
    longFreeKick: 'أولوية الكرات الثابتة والعرضيات البعيدة.',
  },
};

function tSetPieceLabel(lang: LangCode, role: SetPieceRole): string {
  return SET_PIECE_LABELS_ALL[lang]?.[role] || SET_PIECE_LABELS_ALL.en[role];
}
function tSetPieceHint(lang: LangCode, role: SetPieceRole): string {
  return SET_PIECE_HINTS_CORE[lang]?.[role] || SET_PIECE_HINTS_CORE.en[role];
}

const COACH_ROLE_I18N: Record<LangCode, Record<CoachRole, { title: string; bonusDesc: string }>> = {
  tr: {
    assistant: { title: 'Baş Yardımcı Antrenör', bonusDesc: 'Taktik uyum, maç içi güç ve form artışı sağlar.' },
    fitness: { title: 'Kondisyon & Fizik Antrenörü', bonusDesc: 'Maç içi enerji kaybını azaltır ve sakatlık dönüşünü hızlandırır.' },
    youth: { title: 'Gençlik Gelişim Sorumlusu', bonusDesc: 'A takım gençleri ve altyapı yeteneklerinin haftalık gelişimini artırır.' },
    gk: { title: 'Kaleci Antrenörü', bonusDesc: 'Kalecilerin maç performansını ve haftalık gelişimini güçlendirir.' },
  },
  en: {
    assistant: { title: 'Assistant Manager', bonusDesc: 'Improves tactical cohesion, matchday strength, and player form.' },
    fitness: { title: 'Fitness & Conditioning Coach', bonusDesc: 'Reduces in-match stamina drain and speeds up injury recovery.' },
    youth: { title: 'Head of Youth Development', bonusDesc: 'Accelerates weekly growth of young players and academy prospects.' },
    gk: { title: 'Goalkeeping Coach', bonusDesc: 'Boosts goalkeeper match performance and weekly progression.' },
  },
  es: {
    assistant: { title: 'Segundo Entrenador', bonusDesc: 'Mejora la cohesión táctica, la fuerza en partido y la forma.' },
    fitness: { title: 'Preparador Físico', bonusDesc: 'Reduce el desgaste físico y acelera la recuperación.' },
    youth: { title: 'Jefe de Cantera', bonusDesc: 'Acelera el progreso semanal de jóvenes y canteranos.' },
    gk: { title: 'Entrenador de Porteros', bonusDesc: 'Potencia el rendimiento y desarrollo de porteros.' },
  },
  pt: {
    assistant: { title: 'Treinador Adjunto', bonusDesc: 'Melhora a coesão tática, a força em jogo e a forma.' },
    fitness: { title: 'Preparador Físico', bonusDesc: 'Reduz o desgaste em jogo e acelera a recuperação.' },
    youth: { title: 'Diretor de Formação', bonusDesc: 'Aumenta a evolução semanal de jovens e da academia.' },
    gk: { title: 'Treinador de Guarda-Redes', bonusDesc: 'Reforça o desempenho e a evolução dos guarda-redes.' },
  },
  de: {
    assistant: { title: 'Co-Trainer', bonusDesc: 'Verbessert taktische Abstimmung, Spielstärke und Form.' },
    fitness: { title: 'Athletiktrainer', bonusDesc: 'Reduziert Ausdauerverlust und beschleunigt die Heilung.' },
    youth: { title: 'Nachwuchsleiter', bonusDesc: 'Steigert die wöchentliche Entwicklung junger Talente.' },
    gk: { title: 'Torwarttrainer', bonusDesc: 'Verbessert Torwartleistung und Entwicklung.' },
  },
  it: {
    assistant: { title: 'Allenatore in Seconda', bonusDesc: 'Migliora coesione tattica, forza in gara e forma.' },
    fitness: { title: 'Preparatore Atletico', bonusDesc: 'Riduce il calo di energia e accelera il recupero.' },
    youth: { title: 'Responsabile Giovanili', bonusDesc: 'Accelera la crescita settimanale dei giovani.' },
    gk: { title: 'Preparatore Portieri', bonusDesc: 'Potenzia rendimento e crescita dei portieri.' },
  },
  fr: {
    assistant: { title: 'Entraîneur Adjoint', bonusDesc: 'Améliore la cohésion tactique, la force et la forme.' },
    fitness: { title: 'Préparateur Physique', bonusDesc: 'Réduit la fatigue et accélère la récupération.' },
    youth: { title: 'Responsable Formation', bonusDesc: 'Accélère la progression hebdomadaire des jeunes.' },
    gk: { title: 'Entraîneur des Gardiens', bonusDesc: 'Renforce les performances des gardiens.' },
  },
  nl: {
    assistant: { title: 'Assistent-Trainer', bonusDesc: 'Verbetert tactische samenhang, wedstrijdsterkte en vorm.' },
    fitness: { title: 'Fysiektrainer', bonusDesc: 'Vermindert vermoeidheid en versnelt blessureherstel.' },
    youth: { title: 'Hoofd Jeugdopleiding', bonusDesc: 'Versnelt wekelijkse groei van jeugdspelers.' },
    gk: { title: 'Keeperstrainer', bonusDesc: 'Versterkt prestaties en ontwikkeling van keepers.' },
  },
  hr: {
    assistant: { title: 'Pomoćni Trener', bonusDesc: 'Poboljšava taktičku uigranost, snagu i formu.' },
    fitness: { title: 'Kondicijski Trener', bonusDesc: 'Smanjuje pad snage i ubrzava oporavak od ozljeda.' },
    youth: { title: 'Voditelj Škole Nogometa', bonusDesc: 'Ubrzava tjedni razvoj mladih igrača.' },
    gk: { title: 'Trener Vratara', bonusDesc: 'Jača učinak i razvoj vratara.' },
  },
  no: {
    assistant: { title: 'Assistenttrener', bonusDesc: 'Bedrer taktisk samspill, kampstyrke og form.' },
    fitness: { title: 'Fysisk Trener', bonusDesc: 'Reduserer energitap og gir raskere skadefrihet.' },
    youth: { title: 'Utviklingsleder', bonusDesc: 'Øker ukentlig utvikling for unge spillere.' },
    gk: { title: 'Keepertrener', bonusDesc: 'Styrker keeperevner og ukentlig fremgang.' },
  },
  da: {
    assistant: { title: 'Assistenttræner', bonusDesc: 'Forbedrer taktisk sammenhæng, kampstyrke og form.' },
    fitness: { title: 'Fysisk Træner', bonusDesc: 'Mindsker energitab og fremskynder skadesheling.' },
    youth: { title: 'Ungdomsudviklingschef', bonusDesc: 'Øger ugentlig udvikling af unge talenter.' },
    gk: { title: 'Målmandstræner', bonusDesc: 'Styrker målmandspræstation og udvikling.' },
  },
  sv: {
    assistant: { title: 'Assisterande Tränare', bonusDesc: 'Förbättrar taktiskt samspel, matchstyrka och form.' },
    fitness: { title: 'Fystränare', bonusDesc: 'Minskar energiförlust och snabbar upp återhämtning.' },
    youth: { title: 'Akademichef', bonusDesc: 'Ökar veckovis utveckling för unga spelare.' },
    gk: { title: 'Målvaktstränare', bonusDesc: 'Förstärker målvaktsprestation och utveckling.' },
  },
  ru: {
    assistant: { title: 'Старший Помощник', bonusDesc: 'Улучшает тактическую слаженность, силу и форму.' },
    fitness: { title: 'Тренер по Физподготовке', bonusDesc: 'Снижает утомляемость и ускоряет восстановление.' },
    youth: { title: 'Руководитель Академии', bonusDesc: 'Ускоряет еженедельный прогресс молодых игроков.' },
    gk: { title: 'Тренер Вратарей', bonusDesc: 'Повышает игру и развитие вратарей.' },
  },
  uk: {
    assistant: { title: 'Асистент Тренера', bonusDesc: 'Покращує тактичну зіграність, силу та форму.' },
    fitness: { title: 'Тренер з Фізпідготовки', bonusDesc: 'Зменшує втому та пришвидшує відновлення.' },
    youth: { title: 'Керівник Академії', bonusDesc: 'Прискорює щотижневий прогрес молоді.' },
    gk: { title: 'Тренер Воротарів', bonusDesc: 'Підсилює гру та розвиток воротарів.' },
  },
  pl: {
    assistant: { title: 'Asystent Trenera', bonusDesc: 'Poprawia zgranie taktyczne, siłę meczową i formę.' },
    fitness: { title: 'Trener Przygotowania Fiz.', bonusDesc: 'Zmniejsza spadek sił i przyspiesza powrót do zdrowia.' },
    youth: { title: 'Dyrektor Akademii', bonusDesc: 'Przyspiesza tygodniowy rozwój młodych zawodników.' },
    gk: { title: 'Trener Bramkarzy', bonusDesc: 'Wzmacnia formę i rozwój bramkarzy.' },
  },
  el: {
    assistant: { title: 'Βοηθός Προπονητή', bonusDesc: 'Βελτιώνει την τακτική συνοχή, δύναμη και φόρμα.' },
    fitness: { title: 'Γυμναστής', bonusDesc: 'Μειώνει την κούραση και επιταχύνει την αποθεραπεία.' },
    youth: { title: 'Υπεύθυνος Ακαδημίας', bonusDesc: 'Επιταχύνει την εβδομαδιαία πρόοδο των νεαρών.' },
    gk: { title: 'Προπονητής Τερματοφυλάκων', bonusDesc: 'Ενισχύει την απόδοση και εξέλιξη των τερματοφυλάκων.' },
  },
  sr: {
    assistant: { title: 'Pomoćni Trener', bonusDesc: 'Unapređuje taktičku uigranost, snagu i formu.' },
    fitness: { title: 'Kondicioni Trener', bonusDesc: 'Smanjuje zamor i ubrzava oporavak od povreda.' },
    youth: { title: 'Direktor Omladinske Škole', bonusDesc: 'Ubrzava nedeljni razvoj mladih igrača.' },
    gk: { title: 'Trener Golmana', bonusDesc: 'Jača učinak i razvoj golmana.' },
  },
  cs: {
    assistant: { title: 'Asistent Trenéra', bonusDesc: 'Zlepšuje taktickou souhru, sílu v zápase i formu.' },
    fitness: { title: 'Kondiční Trenér', bonusDesc: 'Snižuje únavu a urychluje léčbu zranění.' },
    youth: { title: 'Šéftrenér Mládeže', bonusDesc: 'Zrychluje týdenní rozvoj mladých hráčů.' },
    gk: { title: 'Trenér Brankářů', bonusDesc: 'Posiluje výkonnost a růst brankářů.' },
  },
  ro: {
    assistant: { title: 'Antrenor Secund', bonusDesc: 'Îmbunătățește coeziunea tactică, forța și forma.' },
    fitness: { title: 'Preparator Fizic', bonusDesc: 'Reduce oboseala și grăbește recuperarea.' },
    youth: { title: 'Șef Centru de Juvenili', bonusDesc: 'Accelerează creșterea săptămânală a tinerilor.' },
    gk: { title: 'Antrenor cu Portarii', bonusDesc: 'Crește randamentul și evoluția portarilor.' },
  },
  ar_ma: {
    assistant: { title: 'المدرب المساعد', bonusDesc: 'يحسن الانسجام التكتيكي والقوة ورفع الجاهزية.' },
    fitness: { title: 'المعد البدني', bonusDesc: 'يقلل استهلاك اللياقة ويسرع الشفاء من الإصابات.' },
    youth: { title: 'مدير تكوين الشبان', bonusDesc: 'يرفع وتيرة التطور الأسبوعي للشبان والأكاديمية.' },
    gk: { title: 'مدرب الحراس', bonusDesc: 'يقوي أداء حراس المرمى وتطورهم الأسبوعي.' },
  },
};

function tCoachRole(lang: LangCode, role: CoachRole): string {
  return COACH_ROLE_I18N[lang]?.[role]?.title || COACH_ROLE_I18N.en[role].title;
}
function tCoachBonus(lang: LangCode, role: CoachRole): string {
  return COACH_ROLE_I18N[lang]?.[role]?.bonusDesc || COACH_ROLE_I18N.en[role].bonusDesc;
}

const ARCHETYPE_I18N: Record<LangCode, Record<ArchetypeKey, string>> = {
  tr: {
    tower_st: 'Kule Santrafor', agile_finisher: 'Çevik Bitirici', aerial_cb: 'Hava Hakimi',
    physical_cb: 'Fizikli Stoper', tall_gk: 'Uzun Kaleci', ball_winner: 'Fizikli Kesici',
    inverted_winger: 'Ters Ayaklı Kanat', direct_winger: 'Çizgi Kanadı', agile_playmaker: 'Çevik Oyun Kurucu',
    strong_build: 'Güçlü Yapı', agile_light: 'Atik & Hafif', balanced_phys: 'Dengeli Fizik',
  },
  en: {
    tower_st: 'Target Man', agile_finisher: 'Agile Finisher', aerial_cb: 'Aerial Commander',
    physical_cb: 'Physical Stopper', tall_gk: 'Commanding GK', ball_winner: 'Physical Destroyer',
    inverted_winger: 'Inverted Winger', direct_winger: 'Touchline Winger', agile_playmaker: 'Agile Playmaker',
    strong_build: 'Strong Build', agile_light: 'Agile & Light', balanced_phys: 'Balanced Frame',
  },
  es: {
    tower_st: 'Delantero Torre', agile_finisher: 'Definidor Ágil', aerial_cb: 'Dominador Aéreo',
    physical_cb: 'Central Físico', tall_gk: 'Portero Alto', ball_winner: 'Recuperador Físico',
    inverted_winger: 'Extremo Invertido', direct_winger: 'Extremo Puro', agile_playmaker: 'Creador Ágil',
    strong_build: 'Físico Potente', agile_light: 'Ágil y Ligero', balanced_phys: 'Físico Equilibrado',
  },
  pt: {
    tower_st: 'Ponta de Referência', agile_finisher: 'Finalizador Ágil', aerial_cb: 'Mestre Aéreo',
    physical_cb: 'Central Físico', tall_gk: 'Guarda-Redes Alto', ball_winner: 'Trinco Físico',
    inverted_winger: 'Extremo Invertido', direct_winger: 'Extremo de Linha', agile_playmaker: 'Criador Ágil',
    strong_build: 'Físico Forte', agile_light: 'Ágil e Leve', balanced_phys: 'Físico Equilibrado',
  },
  de: {
    tower_st: 'Zielspieler', agile_finisher: 'Flixer Knipser', aerial_cb: 'Kopfballstark',
    physical_cb: 'Robuster IV', tall_gk: 'Großer Torwart', ball_winner: 'Abräumer',
    inverted_winger: 'Inverser Flügel', direct_winger: 'Linienflügel', agile_playmaker: 'Agiler Spielmacher',
    strong_build: 'Kräftige Statur', agile_light: 'Agil & Leicht', balanced_phys: 'Ausgewogene Physis',
  },
  fr: {
    tower_st: 'Pivot Aérien', agile_finisher: 'Finisseur Agile', aerial_cb: 'Tour de Contrôle',
    physical_cb: 'Défenseur Puissant', tall_gk: 'Grand Gardien', ball_winner: 'Récupérateur Physique',
    inverted_winger: 'Ailier Inversé', direct_winger: 'Ailier de Débordement', agile_playmaker: 'Meneur Agile',
    strong_build: 'Gabarit Solide', agile_light: 'Vif & Léger', balanced_phys: 'Physique Équilibré',
  },
  it: {
    tower_st: 'Centravanti Torre', agile_finisher: 'Finalizzatore Agile', aerial_cb: 'Dominatore Aereo',
    physical_cb: 'Centrale Fisico', tall_gk: 'Portiere Alto', ball_winner: 'Incontrista Fisico',
    inverted_winger: 'Ala Invertita', direct_winger: 'Ala Pura', agile_playmaker: 'Regista Agile',
    strong_build: 'Struttura Forte', agile_light: 'Agile e Leggero', balanced_phys: 'Fisico Equilibrato',
  },
  nl: {
    tower_st: 'Aanspeelpunt', agile_finisher: 'Wilde Afmaker', aerial_cb: 'Luchtheerser',
    physical_cb: 'Fysieke Mandekker', tall_gk: 'Lange Keeper', ball_winner: 'Balafpakker',
    inverted_winger: 'Binnenwaartse Buiten', direct_winger: 'Lijnspeler', agile_playmaker: 'Wilde Spelmaker',
    strong_build: 'Sterke Bouw', agile_light: 'Snel & Licht', balanced_phys: 'Evenwichtige Bouw',
  },
  hr: {
    tower_st: 'Sidreni Napadač', agile_finisher: 'Okretan Egzekutor', aerial_cb: 'Zračni Dominator',
    physical_cb: 'Fizički Stoper', tall_gk: 'Visoki Golman', ball_winner: 'Fizički Razarač',
    inverted_winger: 'Obrnuto Krilo', direct_winger: 'Klasično Krilo', agile_playmaker: 'Okretan Razigravač',
    strong_build: 'Snažna Građa', agile_light: 'Okretan i Lagan', balanced_phys: 'Uravnotežena Građa',
  },
  no: {
    tower_st: 'Målspiss', agile_finisher: 'Rask Avslutter', aerial_cb: 'Hodesterk Stopper',
    physical_cb: 'Fysisk Midtstopper', tall_gk: 'Høy Keeper', ball_winner: 'Ballvinner',
    inverted_winger: 'Invers Kant', direct_winger: 'Linjekant', agile_playmaker: 'Rask Playmaker',
    strong_build: 'Sterk Kropp', agile_light: 'Rask & Lett', balanced_phys: 'Balansert Kropp',
  },
  da: {
    tower_st: 'Målscorer', agile_finisher: 'Adræt Afslutter', aerial_cb: 'Hovedstærk Forsvarer',
    physical_cb: 'Fysisk Forsvarer', tall_gk: 'Høj Målmand', ball_winner: 'Boldvinder',
    inverted_winger: 'Inverteret Kant', direct_winger: 'Linjekant', agile_playmaker: 'Adræt Playmaker',
    strong_build: 'Stærk Fysik', agile_light: 'Adræt & Let', balanced_phys: 'Balanceret Fysik',
  },
  sv: {
    tower_st: 'Målskytt', agile_finisher: 'Kvick Avslutare', aerial_cb: 'Huvudstark Back',
    physical_cb: 'Fysisk Mittback', tall_gk: 'Lång Målvakt', ball_winner: 'Bollvinnare',
    inverted_winger: 'Inverterad Ytter', direct_winger: 'Linjeytter', agile_playmaker: 'Kvick Spelfördelare',
    strong_build: 'Stark Fysik', agile_light: 'Kvick & Lätt', balanced_phys: 'Balanserad Fysik',
  },
  ru: {
    tower_st: 'Нападающий-столб', agile_finisher: 'Юркий бомбардир', aerial_cb: 'Хозяин воздуха',
    physical_cb: 'Мощный защитник', tall_gk: 'Высокий вратарь', ball_winner: 'Жёсткий разрушитель',
    inverted_winger: 'Инвертированный вингер', direct_winger: 'Фланговый бегунок', agile_playmaker: 'Юркий плеймейкер',
    strong_build: 'Крепкое телосложение', agile_light: 'Шустрый и лёгкий', balanced_phys: 'Баланс физики',
  },
  uk: {
    tower_st: 'Нападник-стовп', agile_finisher: 'Спритний бомбардир', aerial_cb: 'Володар повітря',
    physical_cb: 'Потужний захисник', tall_gk: 'Високий воротар', ball_winner: 'Жорсткий руйнівник',
    inverted_winger: 'Інвертований вінгер', direct_winger: 'Фланговий вінгер', agile_playmaker: 'Спритний плеймейкер',
    strong_build: 'Міцна статура', agile_light: 'Спритний і легкий', balanced_phys: 'Баланс фізики',
  },
  pl: {
    tower_st: 'Snajper Wysoki', agile_finisher: 'Zwinny Wykończeniowiec', aerial_cb: 'Król Powietrza',
    physical_cb: 'Fizyczny Stoper', tall_gk: 'Wysoki Bramkarz', ball_winner: 'Przecinak Fizyczny',
    inverted_winger: 'Odwrócone Skrzydło', direct_winger: 'Skrzydłowy Liniowy', agile_playmaker: 'Zwinny Rozgrywający',
    strong_build: 'Mocna Sylwetka', agile_light: 'Zwinny i Lekki', balanced_phys: 'Zrównoważona Budowa',
  },
  el: {
    tower_st: 'Φορ Περιοχής', agile_finisher: 'Ευέλικτος Εκτελεστής', aerial_cb: 'Κυρίαρχος Αέρα',
    physical_cb: 'Δυναμικός Στόπερ', tall_gk: 'Ψηλός Τερματοφύλακας', ball_winner: 'Ανασταλτικός Ισχύος',
    inverted_winger: 'Ανάποδο Εξτρέμ', direct_winger: 'Κλασικό Εξτρέμ', agile_playmaker: 'Ευέλικτος Οργανωτής',
    strong_build: 'Δυνατή Σωματοδομή', agile_light: 'Ελαφρύς & Γρήγορος', balanced_phys: 'Ισορροπημένη Φυσική',
  },
  sr: {
    tower_st: 'Sidraš Napadač', agile_finisher: 'Okretan Egzekutor', aerial_cb: 'Dominator u Vazduhu',
    physical_cb: 'Fizički Štoper', tall_gk: 'Visoki Golman', ball_winner: 'Fizički Razarač',
    inverted_winger: 'Obrnuto Krilo', direct_winger: 'Klasično Krilo', agile_playmaker: 'Okretan Plejmejker',
    strong_build: 'Snažna Građa', agile_light: 'Okretan i Lagan', balanced_phys: 'Uravnotežena Građa',
  },
  cs: {
    tower_st: 'Hrotový Útočník', agile_finisher: 'Hbitý Zakončovatel', aerial_cb: 'Vládce Vzduchu',
    physical_cb: 'Fyzický Stoper', tall_gk: 'Vysoký Brankář', ball_winner: 'Fyzický Bourač',
    inverted_winger: 'Obrácené Křídlo', direct_winger: 'Čárové Křídlo', agile_playmaker: 'Hbitý Tvůrce Hry',
    strong_build: 'Silná Stavba Těla', agile_light: 'Hbitý a Lehký', balanced_phys: 'Vyvážená Stavba',
  },
  ro: {
    tower_st: 'Atacant Turn', agile_finisher: 'Finalizator Agil', aerial_cb: 'Dominator Aerian',
    physical_cb: 'Fundaș Fizic', tall_gk: 'Portar Înalt', ball_winner: 'Recuperator Fizic',
    inverted_winger: 'Extremă Inversată', direct_winger: 'Extremă de Bandă', agile_playmaker: 'Coordonator Agil',
    strong_build: 'Constituție Puternică', agile_light: 'Agil și Ușor', balanced_phys: 'Fizic Echilibrat',
  },
  ar_ma: {
    tower_st: 'مهاجم صندوق', agile_finisher: 'قناص سريع', aerial_cb: 'قائد الكرات الهوائية',
    physical_cb: 'مدافع قوي', tall_gk: 'حارس فارع الطول', ball_winner: 'قاطع كرات بدني',
    inverted_winger: 'جناح عكسي', direct_winger: 'جناح خط', agile_playmaker: 'صانع ألعاب رشيق',
    strong_build: 'بنية قوية', agile_light: 'خفيف ورشيق', balanced_phys: 'بنية متوازنة',
  },
};

function tArchetype(lang: LangCode, key: ArchetypeKey): string {
  return ARCHETYPE_I18N[lang]?.[key] || ARCHETYPE_I18N.en[key];
}

const STYLE_DESC_BY_LANG: Record<LangCode, Record<Style, string>> = {
  tr: {
    'Hücum': 'Önde kalabalık ve cesur bir hücum anlayışı. Oyuncular sık sık ceza sahasına koşu atar, gol üretimi belirgin şekilde artar. Ancak ileri çıkışlar nedeniyle savunma arkası boşluklar oluşabilir ve kondisyon tüketimi standart oyuna göre daha yüksektir.',
    'Dengeli': 'Hücum ve savunma arasında kontrollü denge kurar. Takım bloklar arası mesafeyi korur, gereksiz risk almaz ve maçın gidişatına göre tempoyu ayarlar. Her kadro yapısına uyum sağlayan güvenli temel sistemdir.',
    'Savunma': 'Disiplinli ve kompakt savunma düzeni önceliklidir. Rakibe şut ve geçiş alanı bırakılmaz, yenilen gol sayısı ciddi oranda azalır. Hücumda daha sabırlı oynanır ve oyuncular maç boyunca enerjisini korur.',
    'Gegenpres': 'Top kaybedildiği anda ön alanda boğucu ve agresif baskı uygular. Rakibi hataya zorlayıp tehlikeli bölgelerde top kaparak çok yüksek gol fırsatı üretir. Yüksek tempo nedeniyle oyuncular hızlı yorulur; güçlü kondisyon ve geniş yedek kulübesi gerektirir.',
    'Tiki Taka': 'Kısa, hızlı yerden paslar ve üçgenlerle topa hükmeder. Topu ayakta tutarak rakibin hücum ritmini kırar ve savunmayı doğal olarak korur. Pas kalitesi yüksek teknik orta saha ve çevik oyuncularla en yüksek verimi verir.',
    'Uzun Top': 'Orta sahayı hızla geçip savunma arkasına veya kule forvetlere direkt uzun toplar gönderir. Hava topları ve ikinci top kazanımlarında büyük üstünlük sağlar. Uzun boylu, fizikli santrafor ve güçlü orta saha oyuncularıyla çok etkilidir.',
    'Kanat Oyunu': 'Oyunu sahanın kenarlarına yayarak bek bindirmeleri ve çizgi ortalarıyla pozisyon arar. Kanat forvetlerin bire bir etkinliklerini ve ceza sahasına kesilen ortaları öne çıkarır. Hızlı kanatlar ve hava topuna hakim forvetlerle idealdir.',
    'Kontra Atak': 'Rakibi kendi yarı sahasında karşılayıp topu kaptığı anda yıldırım hızıyla geçiş hücumuna çıkar. Savunma güvenliği yüksektir ve oyuncuların kondisyon tüketimi düşüktür. Özellikle güçlü rakiplere karşı deplasmanda çok etkilidir.',
    'Komple Hücum': 'Bekler ve orta sahalar dahil tüm hatlarla rakip kaleye yüklenir. Maçın en yüksek gol ve baskı potansiyelini sunar ancak savunmada ciddi açıklar verir ve enerjiyi çok hızlı tüketir. Geriye düşülen kritik dakikalarda veya mutlak galibiyet gereken maçlarda tercih edilir.',
    'Komple Savunma': 'Ceza sahası önünde çok derin ve katı bir savunma duvarı örer. Gol yeme ihtimalini en aza indirir ve kondisyonu maksimum düzeyde korur, ancak hücum üretimi oldukça sınırlıdır. Skoru korumak veya çok güçlü rakiplerden puan koparmak için idealdir.',
  },
  en: {
    'Hücum': 'Bold, numbers-forward attacking football. Players make frequent runs into the box to boost goal output, though space can open behind the defense and stamina drains faster.',
    'Dengeli': 'Controlled balance between attack and defense. Keeps compact lines without taking unnecessary risks—a reliable foundation for any squad.',
    'Savunma': 'Disciplined, compact defending comes first. Limits opponent shots and transitions while conserving player stamina, at the cost of fewer attacking numbers.',
    'Gegenpres': 'Relentless counter-pressing immediately after losing possession. Forces errors high up the pitch for big chances, but drains stamina rapidly and demands strong fitness.',
    'Tiki Taka': 'Short passing triangles and patient possession control. Protects the defense by starving the opponent of the ball; thrives with technical, agile midfielders.',
    'Uzun Top': 'Bypasses midfield with direct vertical long balls and aerial duels. Excels with tall target-man strikers and physical second-ball winners.',
    'Kanat Oyunu': 'Stretches the pitch with overlapping full-backs and crosses into the box. Maximizes wingers and aerial finishers.',
    'Kontra Atak': 'Absorbs pressure in a compact block and explodes into rapid transitions. Low stamina drain and lethal away against stronger sides.',
    'Komple Hücum': 'Throws every line forward for maximum goal threat. Leaves the back line exposed and drains energy quickly—best when chasing a decisive goal.',
    'Komple Savunma': 'Deep, ultra-compact defensive block that minimizes goals conceded and preserves energy, with minimal attacking output. Ideal for protecting a lead.',
  },
  es: {
    'Hücum': 'Marca más goles, pero encaja más.',
    'Dengeli': 'Enfoque equilibrado estándar.',
    'Savunma': 'Encaja menos goles, pero marca menos.',
    'Gegenpres': 'Presión alta constante: alto ritmo y ocasiones, mayor desgaste.',
    'Tiki Taka': 'Posesión con pase corto que protege la defensa.',
    'Uzun Top': 'Balones largos directos y duelos aéreos; ideal para delanteros altos.',
    'Kanat Oyunu': 'Desdoblamientos y centros; potencia a extremos y laterales.',
    'Kontra Atak': 'Bloque compacto y transiciones rápidas; bajo desgaste físico.',
    'Komple Hücum': 'Todas las líneas al ataque: gran amenaza ofensiva, más huecos atrás.',
    'Komple Savunma': 'Bloque bajo defensivo para minimizar los goles encajados.',
  },
  pt: {
    'Hücum': 'Marca mais golos, sofre mais.',
    'Dengeli': 'Abordagem equilibrada padrão.',
    'Savunma': 'Sofre menos golos, marca menos.',
    'Gegenpres': 'Pressão alta constante: ritmo elevado e ocasiões, maior fadiga.',
    'Tiki Taka': 'Posse de bola com passe curto que protege a defesa.',
    'Uzun Top': 'Bolas longas diretas e duelos aéreos; ideal para avançados altos.',
    'Kanat Oyunu': 'Subidas pelas alas e cruzamentos; potencia extremos e laterais.',
    'Kontra Atak': 'Bloco compacto e contra-ataques rápidos; baixo desgaste físico.',
    'Komple Hücum': 'Todas as linhas no ataque: grande ameaça ofensiva, mais espaço atrás.',
    'Komple Savunma': 'Bloco defensivo baixo para minimizar os golos sofridos.',
  },
  de: {
    'Hücum': 'Erzielt mehr Tore, kassiert aber auch mehr.',
    'Dengeli': 'Ausgewogener Standardansatz.',
    'Savunma': 'Kassiert weniger Tore, erzielt aber weniger.',
    'Gegenpres': 'Dauerhaftes Gegenpressing: hohes Tempo und Chancen, schnellerer Kräfteverlust.',
    'Tiki Taka': 'Kurzpass-Ballbesitz, der die Hintermannschaft absichert.',
    'Uzun Top': 'Direkte lange Bälle und Kopfballduelle; passt zu großen Stürmern.',
    'Kanat Oyunu': 'Flügelläufe und Flanken; stärkt Flügelspieler und Außenverteidiger.',
    'Kontra Atak': 'Kompakter Block und schnelle Konter; geringer Ausdauerverbrauch.',
    'Komple Hücum': 'Alle Mann nach vorn: enorme Torgefahr, hinten anfälliger.',
    'Komple Savunma': 'Tiefer Abwehrblock zur Minimierung von Gegentoren.',
  },
  it: {
    'Hücum': 'Segna più gol, ma ne subisce di più.',
    'Dengeli': 'Approccio equilibrato standard.',
    'Savunma': 'Subisce meno gol, ma ne segna di meno.',
    'Gegenpres': 'Pressing alto costante: ritmi alti e occasioni, maggiore stanchezza.',
    'Tiki Taka': 'Possesso palla con passaggi corti che protegge la difesa.',
    'Uzun Top': 'Lancioni diretti e duelli aerei; ideale per punte alte.',
    'Kanat Oyunu': 'Sovrapposizioni e cross; esalta esterni e terzini.',
    'Kontra Atak': 'Blocco compatto e ripartenze rapide; basso consumo energetico.',
    'Komple Hücum': 'Tutti all’attacco: grande pericolosità offensiva, più spazi dietro.',
    'Komple Savunma': 'Blocco difensivo basso per ridurre al minimo i gol subiti.',
  },
  fr: {
    'Hücum': 'Marque plus de buts, en encaisse davantage.',
    'Dengeli': 'Approche équilibrée standard.',
    'Savunma': 'Encaisse moins de buts, en marque moins.',
    'Gegenpres': 'Pressing haut incessant : rythme élevé et occasions, fatigue plus rapide.',
    'Tiki Taka': 'Possession par passes courtes qui protège la défense.',
    'Uzun Top': 'Jeu long direct et duels aériens ; idéal pour avant-centres grands.',
    'Kanat Oyunu': 'Débordements et centres ; met en valeur ailiers et latéraux.',
    'Kontra Atak': 'Bloc compact et contres rapides ; faible dépense physique.',
    'Komple Hücum': 'Toutes les lignes à l’attaque : forte menace offensive, espaces derrière.',
    'Komple Savunma': 'Bloc défensif bas pour réduire les buts encaissés.',
  },
  nl: {
    'Hücum': 'Scoort meer doelpunten, krijgt er ook meer tegen.',
    'Dengeli': 'Standaard evenwichtige speelwijze.',
    'Savunma': 'Krijgt minder doelpunten tegen, scoort er minder.',
    'Gegenpres': 'Voortdurende hoge druk: hoog tempo en kansen, snellere vermoeidheid.',
    'Tiki Taka': 'Kort combinatiespel en balbezit dat de verdediging beschermt.',
    'Uzun Top': 'Directe lange ballen en luchtduels; past bij lange spitsen.',
    'Kanat Oyunu': 'Opkomende backs en voorzetten; versterkt buitenspelers en vleugelbacks.',
    'Kontra Atak': 'Compact blok en snelle counters; laag energieverbruik.',
    'Komple Hücum': 'Alles op de aanval: grote dreiging voorin, kwetsbaar achterin.',
    'Komple Savunma': 'Laag verdedigend blok om tegendoelpunten te minimaliseren.',
  },
  hr: {
    'Hücum': 'Više zabijaš, ali i više primaš.',
    'Dengeli': 'Uravnotežen pristup igri.',
    'Savunma': 'Manje primaš, ali i manje zabijaš.',
    'Gegenpres': 'Neprestani visoki presing: visok tempo i prilike, brži zamor.',
    'Tiki Taka': 'Kratka dodavanja i posjed koji čuvaju zadnju liniju.',
    'Uzun Top': 'Izravne duge lopte i zračni dueli; odgovara visokim napadačima.',
    'Kanat Oyunu': 'Ubacivanja po bokovima i centaršutevi; ističe krila i bekove.',
    'Kontra Atak': 'Kompaktan blok i brze kontre; niska potrošnja energije.',
    'Komple Hücum': 'Sve linije u napadu: velika opasnost, ranjiva obrana.',
    'Komple Savunma': 'Dubok obrambeni blok za minimalan broj primljenih golova.',
  },
  no: {
    'Hücum': 'Scorer flere mål, slipper inn flere.',
    'Dengeli': 'Balansert standardtilnærming.',
    'Savunma': 'Slipper inn færre mål, scorer færre.',
    'Gegenpres': 'Høyt press: høyt tempo og sjanser, raskere tretthet.',
    'Tiki Taka': 'Korte pasninger og ballbesittelse som beskytter forsvaret.',
    'Uzun Top': 'Direkte langballer og hodedueller; passer høye spisser.',
    'Kanat Oyunu': 'Overlapp og innlegg; løfter vinger og backer.',
    'Kontra Atak': 'Kompakt blokk og raske kontringer; lavt energitap.',
    'Komple Hücum': 'Alle fremover: stor måltrussel, sårbart bakover.',
    'Komple Savunma': 'Dyp forsvarsblokk som minimerer baklengsmål.',
  },
  da: {
    'Hücum': 'Scorer flere mål, lukker flere ind.',
    'Dengeli': 'Balanceret standardtilgang.',
    'Savunma': 'Lukker færre mål ind, scorer færre.',
    'Gegenpres': 'Højt pres: højt tempo og chancer, hurtigere træthed.',
    'Tiki Taka': 'Korte afleveringer og boldkontrol, der beskytter forsvaret.',
    'Uzun Top': 'Direkte lange bolde og hovedstødsdueller; passer høje angribere.',
    'Kanat Oyunu': 'Overlap og indlæg; fremhæver kanter og backs.',
    'Kontra Atak': 'Kompakt blok og hurtige kontraer; lavt energiforbrug.',
    'Komple Hücum': 'Alle med frem: stor offensiv trussel, sårbart bagude.',
    'Komple Savunma': 'Dyb defensiv blok, der minimerer indkasserede mål.',
  },
  sv: {
    'Hücum': 'Gör fler mål, släpper in fler.',
    'Dengeli': 'Balanserad standardstil.',
    'Savunma': 'Släpper in färre mål, gör färre.',
    'Gegenpres': 'Hög press: högt tempo och chanser, snabbare trötthet.',
    'Tiki Taka': 'Korta passningar och bollinnehav som skyddar backlinjen.',
    'Uzun Top': 'Direkta långbollar och luftdueller; passar långa anfallare.',
    'Kanat Oyunu': 'Överlappningar och inlägg; lyfter yttrar och ytterbackar.',
    'Kontra Atak': 'Kompakt block och snabba omställningar; låg energiförbrukning.',
    'Komple Hücum': 'Alla till anfall: stort målhot, sårbart bakåt.',
    'Komple Savunma': 'Djupt försvarsblock som minimerar insläppta mål.',
  },
  ru: {
    'Hücum': 'Больше забиваете, но и больше пропускаете.',
    'Dengeli': 'Сбалансированный стиль игры.',
    'Savunma': 'Меньше пропускаете, но и меньше забиваете.',
    'Gegenpres': 'Высокий прессинг: высокий темп и моменты, быстрая усталость.',
    'Tiki Taka': 'Короткий пас и контроль мяча, защищающие оборону.',
    'Uzun Top': 'Длинные передачи и верховая борьба; подходит высоким форвардам.',
    'Kanat Oyunu': 'Подключения по флангам и навесы; усиливает крайних игроков.',
    'Kontra Atak': 'Компактный блок и быстрые контратаки; малый расход сил.',
    'Komple Hücum': 'Все в атаке: высокая острота, уязвимость сзади.',
    'Komple Savunma': 'Глубокий оборонительный блок с минимумом пропущенных.',
  },
  uk: {
    'Hücum': 'Більше забиваєте, але й більше пропускаєте.',
    'Dengeli': 'Збалансований стиль гри.',
    'Savunma': 'Менше пропускаєте, але й менше забиваєте.',
    'Gegenpres': 'Високий пресинг: високий темп і моменти, швидша втома.',
    'Tiki Taka': 'Короткий пас і контроль мʼяча, що бережуть оборону.',
    'Uzun Top': 'Довгі передачі та верхові єдиноборства; підходить високим форвардам.',
    'Kanat Oyunu': 'Флангові проходи та навіси; підсилює флангових гравців.',
    'Kontra Atak': 'Компактний блок і швидкі контратаки; низькі витрати сил.',
    'Komple Hücum': 'Усі в атаці: велика гострота, ризики позаду.',
    'Komple Savunma': 'Глибокий оборонний блок із мінімумом пропущених.',
  },
  pl: {
    'Hücum': 'Więcej strzelasz, ale więcej tracisz.',
    'Dengeli': 'Zrównoważony styl gry.',
    'Savunma': 'Mniej tracisz, ale mniej strzelasz.',
    'Gegenpres': 'Wysoki pressing: szybkie tempo i okazje, większe zmęczenie.',
    'Tiki Taka': 'Krótkie podania i posiadanie piłki chroniące obronę.',
    'Uzun Top': 'Długie piłki i pojedynki w powietrzu; dla wysokich napastników.',
    'Kanat Oyunu': 'Wejścia skrzydłami i dośrodkowania; wspiera skrzydłowych i bocznych.',
    'Kontra Atak': 'Zwarta obrona i szybkie kontry; małe zużycie energii.',
    'Komple Hücum': 'Wszyscy do ataku: duże zagrożenie, odkryty tył.',
    'Komple Savunma': 'Głęboki blok defensywny ograniczający straty bramek.',
  },
  el: {
    'Hücum': 'Περισσότερα γκολ υπέρ, αλλά και περισσότερα κατά.',
    'Dengeli': 'Ισορροπημένη προσέγγιση.',
    'Savunma': 'Λιγότερα γκολ κατά, αλλά και λιγότερα υπέρ.',
    'Gegenpres': 'Συνεχής πίεση ψηλά: υψηλός ρυθμός και ευκαιρίες, ταχύτερη κούραση.',
    'Tiki Taka': 'Κοντινές πάσες και κατοχή που προστατεύουν την άμυνα.',
    'Uzun Top': 'Μακρινές μπαλιές και εναέριες μονομαχίες· ταιριάζει σε ψηλούς φορ.',
    'Kanat Oyunu': 'Πλαγιοκοπήσεις και σέντρες· αναδεικνύει εξτρέμ και μπακ.',
    'Kontra Atak': 'Συμπαγής άμυνα και γρήγορες αντεπιθέσεις· χαμηλή κόπωση.',
    'Komple Hücum': 'Όλοι μπροστά: μεγάλη απειλή, ευάλωτα νώτα.',
    'Komple Savunma': 'Βαθιά αμυντική γραμμή για ελάχιστα γκολ παθητικό.',
  },
  sr: {
    'Hücum': 'Više postižete, ali i više primate.',
    'Dengeli': 'Balansiran pristup igri.',
    'Savunma': 'Manje primate, ali i manje postižete.',
    'Gegenpres': 'Neprekidan visok presing: brz tempo i prilike, brži zamor.',
    'Tiki Taka': 'Kratki pasovi i posed lopte koji čuvaju odbranu.',
    'Uzun Top': 'Direktne duge lopte i vazdušni dueli; odgovara visokim napadačima.',
    'Kanat Oyunu': 'Prodori po bokovima i centaršutevi; ističe krila i bekove.',
    'Kontra Atak': 'Kompaktan blok i brze kontre; mala potrošnja energije.',
    'Komple Hücum': 'Svi u napad: velika opasnost, ranjiva odbrana.',
    'Komple Savunma': 'Dubok odbrambeni blok za minimum primljenih golova.',
  },
  cs: {
    'Hücum': 'Více gólů dáte, ale i více dostanete.',
    'Dengeli': 'Vyvážený herní přístup.',
    'Savunma': 'Méně gólů dostanete, ale méně dáte.',
    'Gegenpres': 'Vysoký presink: rychlé tempo a šance, rychlejší únavu.',
    'Tiki Taka': 'Krátké přihrávky a držení míče chránící obranu.',
    'Uzun Top': 'Přímé dlouhé míče a hlavičkové souboje; sedí vysokým útočníkům.',
    'Kanat Oyunu': 'Krajní náběhy a centry; podporuje křídla a beky.',
    'Kontra Atak': 'Kompaktní blok a rychlé protiútoky; nízká spotřeba sil.',
    'Komple Hücum': 'Všichni do útoku: velká síla vpředu, otevřená obrana.',
    'Komple Savunma': 'Hluboký defenzivní blok minimalizující inkasované góly.',
  },
  ro: {
    'Hücum': 'Marchezi mai multe goluri, dar primești și mai multe.',
    'Dengeli': 'Abordare echilibrată standard.',
    'Savunma': 'Primești mai puține goluri, dar marchezi mai puține.',
    'Gegenpres': 'Presing avansat constant: ritm ridicat și ocazii, oboseală mai rapidă.',
    'Tiki Taka': 'Pase scurte și posesie care protejează linia defensivă.',
    'Uzun Top': 'Mingi lungi directe și dueluri aeriene; ideal pentru atacanți înalți.',
    'Kanat Oyunu': 'Urcări în bandă și centrări; pune în valoare extremele și fundașii laterali.',
    'Kontra Atak': 'Bloc compact și contraatacuri rapide; consum redus de energie.',
    'Komple Hücum': 'Toate liniile în atac: amenințare mare, spații în spate.',
    'Komple Savunma': 'Bloc defensiv adânc pentru a reduce la minimum golurile primite.',
  },
  ar_ma: {
    'Hücum': 'يسجل أهدافاً أكثر ويستقبل أكثر.',
    'Dengeli': 'أسلوب متوازن قياسي.',
    'Savunma': 'يستقبل أهدافاً أقل ويسجل أقل.',
    'Gegenpres': 'ضغط عالٍ مستمر: إيقاع سريع وفرص أكثر، مع إجهاد بدني أسرع.',
    'Tiki Taka': 'استحواذ وتمريرات قصيرة تحمي الخط الخلفي.',
    'Uzun Top': 'كرات طويلة مباشرة وصراعات هوائية؛ يناسب المهاجمين طوال القامة.',
    'Kanat Oyunu': 'انطلاقات الأطراف والعرضيات؛ يعزز الأجنحة والأظهرة.',
    'Kontra Atak': 'تكتل متماسك ومرتدات سريعة؛ استهلاك منخفض للياقة.',
    'Komple Hücum': 'اندفاع هجومي شامل: خطورة كبيرة ومساحات خلف الدفاع.',
    'Komple Savunma': 'تكتل دفاعي عميق لتقليل الأهداف المستقبلة إلى الحد الأدنى.',
  },
};

function tStyleDesc(lang: LangCode, st: Style): string {
  return STYLE_DESC_BY_LANG[lang]?.[st] || STYLE_DESC_BY_LANG.en[st];
}

// ---------- 20 DİL KULÜP SEZON HEDEFİ ÇEVİRİLERİ ----------
type TargetVariantKey = 'direct_promo' | 'promo_push' | 'div2_survival' | 'title' | 'euro' | 'top_half' | 'survival';

const TARGET_TEMPLATES_20: Record<LangCode, Record<TargetVariantKey, string>> = {
  tr: {
    direct_promo: 'İlk {n} İçinde Bitirip Doğrudan Üst Lige Çıkmak',
    promo_push: 'İlk {n} İçinde Yer Alıp Yükselme Hattını Zorlamak',
    div2_survival: 'Küme Düşme Hattından Uzak Kalmak',
    title: 'Şampiyonluk Yarışında Yer Almak ve Kupada İlerlemek',
    euro: 'Avrupa Kupaları Potasını Zorlamak (İlk {n})',
    top_half: 'İlk {n} İçinde İstikrarlı Bir Sezon Geçirmek',
    survival: 'Ligde Kalıcı Olmak ve Düşme Hattından Kaçınmak',
  },
  en: {
    direct_promo: 'Finish Top {n} for Direct Promotion',
    promo_push: 'Finish Top {n} in Promotion Contention',
    div2_survival: 'Stay Clear of the Relegation Zone',
    title: 'Challenge for the Title & Progress in Cup',
    euro: 'Push for European Qualification (Top {n})',
    top_half: 'Finish Top {n} with Steady Form',
    survival: 'Avoid Relegation & Secure Top-Flight Status',
  },
  es: {
    direct_promo: 'Terminar entre los {n} primeros y lograr el ascenso directo',
    promo_push: 'Terminar entre los {n} primeros en la lucha por el ascenso',
    div2_survival: 'Mantenerse lejos de la zona de descenso',
    title: 'Pelear por el título y avanzar en la Copa',
    euro: 'Luchar por puestos europeos (Top {n})',
    top_half: 'Terminar en el Top {n} con regularidad',
    survival: 'Evitar el descenso y asegurar la permanencia',
  },
  pt: {
    direct_promo: 'Terminar no Top {n} para subida direta',
    promo_push: 'Terminar no Top {n} na luta pela subida',
    div2_survival: 'Manter-se longe da zona de despromoção',
    title: 'Lutar pelo título e avançar na Taça',
    euro: 'Lutar pela qualificação europeia (Top {n})',
    top_half: 'Terminar no Top {n} com regularidade',
    survival: 'Evitar a despromoção e garantir a manutenção',
  },
  ar_ma: {
    direct_promo: 'إنهاء الموسم ضمن أول {n} والصعود مباشرة',
    promo_push: 'إنهاء الموسم ضمن أول {n} والمنافسة على الصعود',
    div2_survival: 'الابتعاد عن منطقة الهبوط',
    title: 'المنافسة على اللقب والتقدم في الكأس',
    euro: 'المنافسة على المقاعد الأوروبية (أول {n})',
    top_half: 'إنهاء الموسم ضمن أول {n} بأداء مستقر',
    survival: 'تجنب الهبوط وضمان البقاء في الدوري',
  },
  de: {
    direct_promo: 'Unter den ersten {n} für den direkten Aufstieg landen',
    promo_push: 'Unter den ersten {n} im Aufstiegsrennen bleiben',
    div2_survival: 'Abstand zur Abstiegszone halten',
    title: 'Um die Meisterschaft mitspielen & im Pokal vorankommen',
    euro: 'Um die Europapokal-Plätze kämpfen (Top {n})',
    top_half: 'Eine konstante Saison unter den Top {n} spielen',
    survival: 'Den Abstieg vermeiden und die Klasse halten',
  },
  it: {
    direct_promo: 'Chiudere tra le prime {n} per la promozione diretta',
    promo_push: 'Chiudere tra le prime {n} in lotta promozione',
    div2_survival: 'Restare lontani dalla zona retrocessione',
    title: 'Lottare per il titolo e andare avanti in Coppa',
    euro: 'Lottare per la qualificazione europea (Top {n})',
    top_half: 'Chiudere tra le prime {n} con continuità',
    survival: 'Evitare la retrocessione e conquistare la salvezza',
  },
  fr: {
    direct_promo: 'Finir dans le Top {n} pour la montée directe',
    promo_push: 'Finir dans le Top {n} et jouer la montée',
    div2_survival: 'Rester loin de la zone de relégation',
    title: 'Jouer le titre et aller loin en Coupe',
    euro: 'Viser une qualification européenne (Top {n})',
    top_half: 'Finir dans le Top {n} avec régularité',
    survival: 'Éviter la relégation et assurer le maintien',
  },
  nl: {
    direct_promo: 'Eindigen in de Top {n} voor directe promotie',
    promo_push: 'Eindigen in de Top {n} in de strijd om promotie',
    div2_survival: 'Uit de degradatiezone blijven',
    title: 'Meedoen om de titel en ver komen in de beker',
    euro: 'Strijden om Europees voetbal (Top {n})',
    top_half: 'Stabiel seizoen draaien in de Top {n}',
    survival: 'Degradatie voorkomen en handhaving veiligstellen',
  },
  hr: {
    direct_promo: 'Završiti među prvih {n} za izravan plasman u viši rang',
    promo_push: 'Završiti među prvih {n} u borbi za promociju',
    div2_survival: 'Ostati daleko od zone ispadanja',
    title: 'Boriti se za naslov i napredovati u Kupu',
    euro: 'Boriti se za europska natjecanja (Top {n})',
    top_half: 'Odigrati stabilnu sezonu u Top {n}',
    survival: 'Izbjeći ispadanje i osigurati ostanak u ligi',
  },
  no: {
    direct_promo: 'Havne blant de {n} beste for direkte opprykk',
    promo_push: 'Havne blant de {n} beste i opprykkskampen',
    div2_survival: 'Holde seg unna nedrykksstriden',
    title: 'Kjempe om seriegullet og nå langt i cupen',
    euro: 'Kjempe om europacupplass (Topp {n})',
    top_half: 'Levere en stabil sesong blant de {n} beste',
    survival: 'Unngå nedrykk og sikre plassen',
  },
  da: {
    direct_promo: 'Slutte i Top {n} for direkte oprykning',
    promo_push: 'Slutte i Top {n} i kampen om oprykning',
    div2_survival: 'Holde sig fri af nedrykningszonen',
    title: 'Kæmpe med om mesterskabet og nå langt i pokalen',
    euro: 'Kæmpe om europæisk kvalifikation (Top {n})',
    top_half: 'Spille en stabil sæson i Top {n}',
    survival: 'Undgå nedrykning og sikre overlevelse',
  },
  sv: {
    direct_promo: 'Sluta topp {n} för direkt uppflyttning',
    promo_push: 'Sluta topp {n} och utmana om uppflyttning',
    div2_survival: 'Hålla sig borta från nedflyttningsstriden',
    title: 'Utmana om ligatiteln och gå långt i cupen',
    euro: 'Slåss om Europaplatser (Topp {n})',
    top_half: 'Göra en stabil säsong på topp {n}',
    survival: 'Undvika nedflyttning och säkra kontraktet',
  },
  ru: {
    direct_promo: 'Финишировать в топ-{n} для прямого повышения',
    promo_push: 'Финишировать в топ-{n} в борьбе за повышение',
    div2_survival: 'Держаться подальше от зоны вылета',
    title: 'Бороться за чемпионство и пройти далеко в Кубке',
    euro: 'Бороться за выход в еврокубки (Топ-{n})',
    top_half: 'Провести стабильный сезон в топ-{n}',
    survival: 'Избежать вылета и сохранить прописку в лиге',
  },
  uk: {
    direct_promo: 'Фінішувати у топ-{n} для прямого підвищення',
    promo_push: 'Фінішувати у топ-{n} у боротьбі за підвищення',
    div2_survival: 'Триматися подалі від зони вильоту',
    title: 'Боротися за чемпіонство та просунутися у Кубку',
    euro: 'Боротися за єврокубки (Топ-{n})',
    top_half: 'Провести стабільний сезон у топ-{n}',
    survival: 'Уникнути вильоту та зберегти місце в лізі',
  },
  pl: {
    direct_promo: 'Zakończyć w Top {n} i wywalczyć bezpośredni awans',
    promo_push: 'Zakończyć w Top {n} w walce o awans',
    div2_survival: 'Utrzymać bezpieczną przewagę nad strefą spadkową',
    title: 'Walczyć o mistrzostwo i zajść daleko w Pucharze',
    euro: 'Walczyć o europejskie puchary (Top {n})',
    top_half: 'Zakończyć stabilny sezon w Top {n}',
    survival: 'Uniknąć spadku i utrzymać się w lidze',
  },
  el: {
    direct_promo: 'Τερματισμός στην πρώτη {n}-άδα για απευθείας άνοδο',
    promo_push: 'Τερματισμός στην πρώτη {n}-άδα στη μάχη της ανόδου',
    div2_survival: 'Παραμονή μακριά από τη ζώνη υποβιβασμού',
    title: 'Διεκδίκηση του τίτλου και πορεία στο Κύπελλο',
    euro: 'Μάχη για ευρωπαϊκό εισιτήριο (Top {n})',
    top_half: 'Σταθερή πορεία εντός της πρώτης {n}-άδας',
    survival: 'Αποφυγή υποβιβασμού και παραμονή στην κατηγορία',
  },
  sr: {
    direct_promo: 'Završiti među prvih {n} za direktan plasman u viši rang',
    promo_push: 'Završiti među prvih {n} u borbi za promociju',
    div2_survival: 'Ostati daleko od zone ispadanja',
    title: 'Boriti se za titulu i napredovati u Kupu',
    euro: 'Boriti se za evropska takmičenja (Top {n})',
    top_half: 'Odigrati stabilnu sezonu u Top {n}',
    survival: 'Izbegavanje ispadanja i opstanak u ligi',
  },
  cs: {
    direct_promo: 'Skončit v Top {n} a postoupit přímo',
    promo_push: 'Skončit v Top {n} v boji o postup',
    div2_survival: 'Držet se mimo sestupové pásmo',
    title: 'Bojovat o titul a postoupit daleko v poháru',
    euro: 'Bojovat o evropské poháry (Top {n})',
    top_half: 'Odehrát stabilní sezónu v Top {n}',
    survival: 'Vyhnout se sestupu a udržet nejvyšší soutěž',
  },
  ro: {
    direct_promo: 'Clasare în Top {n} pentru promovare directă',
    promo_push: 'Clasare în Top {n} în lupta pentru promovare',
    div2_survival: 'Menținerea departe de zona retrogradării',
    title: 'Lupta pentru titlu și parcurs lung în Cupă',
    euro: 'Lupta pentru cupele europene (Top {n})',
    top_half: 'Un sezon constant în Top {n}',
    survival: 'Evitarea retrogradării și menținerea în ligă',
  },
};

function tSeasonTargetLabel(lang: LangCode, spec: SeasonTargetSpec): string {
  const dict = TARGET_TEMPLATES_20[lang] || TARGET_TEMPLATES_20.en;
  const vKey: TargetVariantKey =
    spec.variant ||
    (spec.category === 'promotion'
      ? 'direct_promo'
      : spec.category === 'title'
        ? 'title'
        : spec.category === 'euro'
          ? 'euro'
          : spec.category === 'top_half'
            ? 'top_half'
            : 'survival');
  const tpl = dict[vKey] || TARGET_TEMPLATES_20.en[vKey];
  return tpl.replace(/\{n\}/g, String(spec.targetRank));
}

// ---------- TAM 20 DİL ARAYÜZ SÖZLÜĞÜ ----------
type UiDict = {
  selectLangTitle: string; selectLangSub: string; changeLang: string; loading: string;
  profileTitle: string; profileSub: string; firstNameLbl: string; lastNameLbl: string; ageLbl: string; nationalityLbl: string; continueBtn: string;
  quickContinue: string; savedSlots: string; slotWord: string; emptySlot: string; newCareer: string;
  loadBtn: string; deleteBtn: string; confirmDel: string; cancelBtn: string;
  mainMenu: string; saveBtn: string; chooseLeague: string; chooseTeam: string;
  backToLeagues: string; showSquad: string; hideSquad: string; startWithClub: string;
  tabLeague: string; tabEuro: string; tabCup: string; tabPlan: string; tabSquad: string;
  tabBoard: string; tabStaff: string; tabAcademy: string; tabTransfer: string;
  tabFixture: string; tabDataBank: string; tabCareer: string; tabNews: string;
  playWeek: string; playCup: string; oppAnalysis: string; advanceBreakBtn: string;
  intlBreakBanner: string; intlBreakPlayBtn: string; intlBreakDesc: string;
  secTable: string; secGoals: string; secAssists: string; secCup: string; secCoeff: string;
  secForm: string; secTactics: string; secRoles: string;
  autoXI: string; autoBtn: string; pressLabel: string;
  livePause: string; liveResume: string; liveSubs: string; liveTactics: string; liveSkip: string; liveContinue: string;
  livePoss: string; liveShots: string; livePasses: string; livePassAcc: string; liveBigChances: string; liveCorners: string; liveBench: string; liveMotm: string;
  sqForSale: string; sqForLoan: string; sqLoanedOut: string; sqLoanedIn: string;
  sqPutSale: string; sqOnSale: string; sqPutLoan: string; sqOnLoan: string;
  sqSendAcademy: string; sqPersuade: string; sqRetire: string; sqBuyOption: string; sqRenew: string;
  statApps: string; statGoals: string; statAssists: string; statEff: string; statInj: string; statBan: string;
  trAll: string; trSale: string; trLoan: string; trFree: string; trScoutBtn: string; trFootAll: string; trOfferBtn: string;
  trSummerPre: string; trSummerPreDesc: string; trSummerRem: string; trSummerRemDesc: string;
  trWinterMid: string; trWinterMidDesc: string; trWinterStart: string; trWinterStartDesc: string;
  trWinterLast: string; trWinterLastDesc: string; trClosed: string; trClosedWinter: string; trClosedSummer: string;
  acadTitle: string; acadCapRule: string; acadTierRule: string; acadTrainRule: string;
  acadAge20Title: string; acadAge20Sub: string; acadUpgradeBtn: string; acadScoutBtn: string;
  acadTrainBtn: string; acadTrainedDone: string; acadPromoteBtn: string; acadReleaseBtn: string;
  acadAge20Promote: string; acadAge20Release: string; acadValueWage: string; acadDevLabel: string; acadPotLabel: string;
  boardTrustLabel: string; boardRuleWindow: string; boardRuleCriteria: string; boardRuleImpact: string;
  boardAcadCard: string; boardAcadDesc: string; boardTrainCard: string; boardTrainDesc: string;
  boardStadCard: string; boardStadDesc: string; boardBudgetCard: string; boardBudgetDesc: string;
  boardUsed: string; boardMax: string; boardBudgetBtn: string;
  boardApprovedLvl: string; boardBudgetAdded: string; boardRejectedRep: string; boardRejectedBudget: string; boardRejectedTrust: string;
  staffProgramTitle: string; staffProgramSub: string; staffSquadTitle: string; staffMarketTitle: string;
  newsPaperBrand: string; newsPreEd: string; newsPostEd: string; newsLegendCol: string;
  newsSecondCol: string; newsFanPulse: string; newsCloseBtn: string; newsKickoffBtn: string;
  dbTitle: string; dbLeagues: string; dbEuroCups: string; dbWorldCup: string; dbEuroChamp: string; dbNationalPlayers: string;
  dbCallupsTitle: string; dbNoCallups: string; dbQualStage: string; dbQualFixtures: string; dbFinalsHistory: string;
  dbNextCycle: string; dbNoFinalsYet: string; dbNoPlayersYet: string; dbGroupWord: string; dbKnockout: string; dbTeamsWord: string; dbMatchdayWord: string;
  fixHome: string; fixAway: string; fixLeagueTag: string; fixWeekShort: string;
  secFixtures: string; fixPrevWeek: string; fixThisWeek: string; fixNextWeek: string; fixWeekN: string; fixEarlier: string; fixLater: string; fixBackNow: string; fixNoMatches: string;
  careerMuseum: string; careerMuseumEmpty: string; careerOffers: string; careerOffersEmpty: string;
  careerStarLevel: string; careerAcceptJob: string;
  wkUnit: string; kCurrency: string;
  themeTitle?: string; themeSub?: string; themeDark?: string; themeLight?: string; themeDarkDesc?: string; themeLightDesc?: string; themeBtn?: string; squadSync?: string; squadSyncSub?: string; tabHome?: string;
};

const TR_UI: UiDict = {
  themeTitle: 'Tema Seçimi', themeSub: 'Oyunu hangi görünümle oynamak istersin? Daha sonra ana menüden değiştirebilirsin.',
  themeDark: 'Koyu Tema', themeLight: 'Açık Tema', themeDarkDesc: 'Gece ve düşük ışık için göz yormayan koyu görünüm.',
  themeLightDesc: 'Gündüz için ferah, aydınlık görünüm.', themeBtn: 'Tema',
  squadSync: 'Kadrolar güncelleniyor...', squadSyncSub: 'Güncel takım kadroları indiriliyor.',
  selectLangTitle: 'Dil Seçimi', selectLangSub: 'Football Team Leader oyununa başlamak için dilini seç.', changeLang: 'Dil', loading: 'Yükleniyor...',
  profileTitle: 'Kariyer Profili', profileSub: 'Menajer kimliğini oluştur ve takım seçimine geç.', firstNameLbl: 'İsim', lastNameLbl: 'Soyisim', ageLbl: 'Yaş (18–75)', nationalityLbl: 'Milliyet', continueBtn: 'Devam Et →',
  quickContinue: 'HIZLI DEVAM', savedSlots: 'Kayıtlı Oyun Slotları', slotWord: 'Slot', emptySlot: 'Boş kayıt alanı', newCareer: 'Yeni Kariyer',
  loadBtn: 'Yükle', deleteBtn: 'Sil', confirmDel: 'Evet, Sil', cancelBtn: 'Vazgeç',
  mainMenu: 'Ana Menü', saveBtn: 'Kaydet', chooseLeague: 'Hangi ligde menajerlik yapacaksın?', chooseTeam: 'Takımını seç',
  backToLeagues: 'Lig seçimine dön', showSquad: 'Kadroyu Gör', hideSquad: 'Kadroyu Gizle', startWithClub: 'ile kariyerine başla',
  tabHome: 'Ana Sayfa', tabLeague: 'Lig', tabEuro: 'Avrupa Macerası', tabCup: 'Ulusal Kupa', tabPlan: 'Oyun Planı', tabSquad: 'Takım Yönetimi',
  tabBoard: 'Yönetim', tabStaff: 'Teknik Ekip', tabAcademy: 'Altyapı', tabTransfer: 'Transfer Merkezi',
  tabFixture: 'Fikstür', tabDataBank: 'Veri Bankası', tabCareer: 'Kariyer', tabNews: 'Haber',
  playWeek: 'Haftayı oyna', playCup: 'Kupa maçını oyna', oppAnalysis: 'Rakip Analizi', advanceBreakBtn: 'Transfer Haftasını İlerlet',
  intlBreakBanner: 'Milli Maç Arası (Liglere Ara Verildi)', intlBreakPlayBtn: 'Milli Maç Arasını Oynat',
  intlBreakDesc: 'Eleme grup maçları oynanıyor. Milli takıma çağrılan oyuncularının dakika, gol ve asist raporları maçlardan sonra gelecek.',
  secTable: 'Puan Tablosu', secGoals: 'Gol Krallığı', secAssists: 'Asist Krallığı', secCup: 'Kupa & Fikstür', secCoeff: 'Ülke Katsayı Puanı',
  secForm: 'Formasyon', secTactics: 'Taktikler', secRoles: 'Takım Rolü',
  autoXI: 'En İyi 11’i Otomatik Kur', autoBtn: 'Otomatik', pressLabel: 'Baskı / Pres',
  livePause: 'Duraklat', liveResume: 'Devam', liveSubs: 'Değişiklik', liveTactics: 'Taktikler', liveSkip: 'Maçı atla (mevcut taktikle bitir)', liveContinue: 'Devam',
  livePoss: 'Topla Oynama', liveShots: 'Şut (İsabet)', livePasses: 'Pas', livePassAcc: 'Pas İsabeti', liveBigChances: 'Net Pozisyon', liveCorners: 'Korner', liveBench: 'Yedekler', liveMotm: 'MAÇIN ADAMI',
  sqForSale: 'Satılık', sqForLoan: 'Kiralık', sqLoanedOut: 'Kirada', sqLoanedIn: 'Gelen',
  sqPutSale: 'Satılığa Koy', sqOnSale: 'Satılık ✓', sqPutLoan: 'Kiraya Koy', sqOnLoan: 'Kiralık ✓',
  sqSendAcademy: 'Altyapıya Gönder (<20)', sqPersuade: 'İkna Et', sqRetire: 'Emekli Et', sqBuyOption: 'Satın Alma Opsiyonu', sqRenew: '+2 Yıl Uzat',
  statApps: 'Maç', statGoals: 'Gol', statAssists: 'Asist', statEff: 'Etki', statInj: 'Sakat', statBan: 'Cezalı',
  trAll: 'Tümü', trSale: 'Satılık', trLoan: 'Kiralık', trFree: 'Serbest', trScoutBtn: 'Gözlemci Gönder (2.0 M€)', trFootAll: 'Ayak: Tümü', trOfferBtn: 'Teklif Gönder',
  trSummerPre: 'Yaz Transfer Dönemi (Sezon Öncesi • {bw} hf)', trSummerPreDesc: 'Sezon başlamadan {bw} transfer haftası + ilk 2 maç haftası açık.',
  trSummerRem: 'Yaz Transfer Dönemi (Kalan: {rem} maç hf)', trSummerRemDesc: '2. hafta maçlarından sonra pencere kapanacak.',
  trWinterMid: 'Kış Transfer Dönemi (Devre Arası • 2/3)', trWinterMidDesc: '1 haftalık kış arası. {w}. hafta maçlarından sonra kapanacak.',
  trWinterStart: 'Kış Transfer Dönemi (1/3)', trWinterStartDesc: '{w}. hafta başladı. Bu maçtan sonra 1 haftalık kış arası var.',
  trWinterLast: 'Kış Transfer Dönemi (Son Hafta • 3/3)', trWinterLastDesc: '{w}. hafta maçlarından sonra pencere kapanacak.',
  trClosed: 'Transfer Dönemi Kapalı', trClosedWinter: 'Kış dönemi {w}. haftada açılacak. Şimdilik sadece serbest oyuncular imzalanabilir.',
  trClosedSummer: 'Yaz dönemi sezon sonunda açılacak. Şimdilik sadece serbest oyuncular imzalanabilir.',
  acadTitle: 'Altyapı Akademisi • Seviye',
  acadCapRule: 'Kapasite: {used}/{cap} • Gençler 16–19 yaş aralığında gelişir, 20 yaşına gelince A takıma alınmazsa serbest kalır.',
  acadTierRule: 'Seviye 5: 2x 90+ Pot, 2x 85-89 Pot, 4x 80-84 Pot, 7x Ortalama • Seviye 4: En yüksek 85-89 Pot.',
  acadTrainRule: 'Özel antrenman haftada 1 kez (0.5 M€) yapılabilir; gelişim yüzdesi %100 olunca oyuncu +1 güç kazanır.',
  acadAge20Title: '20 Yaş Uyarısı — A Takıma Almak İster Misin?', acadAge20Sub: 'Altyapı yaş sınırına (20) ulaştı. A takıma almak istemezsen serbest oyuncu havuzuna düşecek.',
  acadUpgradeBtn: 'Geliştir', acadScoutBtn: 'Yetenek Ara (1.5 M€)',
  acadTrainBtn: 'Özel Antrenman (0.5 M€)', acadTrainedDone: 'Antrenman Yapıldı', acadPromoteBtn: 'A Takıma Al (Ücretsiz)', acadReleaseBtn: 'Bırak',
  acadAge20Promote: 'A Takıma Al', acadAge20Release: 'Serbest Bırak',
  acadValueWage: 'Değer {val} • Maaş {wage}/{wk}', acadDevLabel: 'Gelişim', acadPotLabel: 'Potansiyel',
  boardTrustLabel: 'Yönetim Güveni',
  boardRuleWindow: 'Dönemlik Talep Kuralı: Her transfer döneminde her talep başlığından 1 kez hakkın vardır; yeni transfer döneminde yeniden açılır.',
  boardRuleCriteria: 'Onay / Ret Gerekçesi: Kulübün mali durumu, kariyer itibarı ve güven yüzdesine göre değerlendirilir. Ret halinde yönetim güveni -3 / -4 düşer.',
  boardRuleImpact: 'Güven, İtibar & Bütçe Etkisi: Maç sonuçları, kupalar ve transferler güveni doğrudan etkiler; tesis onayları +2/+3 güven kazandırır.',
  boardAcadCard: 'Altyapıyı Geliştir', boardAcadDesc: 'Altyapı gençlerinin potansiyel tavanını ve keşif kalitesini yükseltir. Onay: +2 güven.',
  boardTrainCard: 'Antrenman Tesisini Geliştir', boardTrainDesc: 'A takım haftalık gelişim hızını her seviyede +%6 artırır. Onay: +2 güven.',
  boardStadCard: 'Stadı Geliştir', boardStadDesc: 'Haftalık maç günü gelirini seviye başına +0.35 M€ artırır (3+ seviye için en az 58 itibar gerekir). Onay: +3 güven.',
  boardBudgetCard: 'Transfer ve Maaş Bütçesi Talep Et', boardBudgetDesc: 'Kulüp kasasına +6.0 M€ (yüksek itibar ve güvende +12.0 M€) ek kaynak aktarır. Onayda -2 güven düşer.',
  boardUsed: 'Bu Dönem Kullanıldı', boardMax: 'Maksimum (5/5)', boardBudgetBtn: 'Transfer ve Maaş Bütçesi Talep Et',
  boardApprovedLvl: 'Talep onaylandı! Yeni seviye: {lvl}', boardBudgetAdded: 'Bütçe talebi onaylandı! +{amt} eklendi.',
  boardRejectedRep: 'Yönetim talebi reddetti: en az {req} itibar gerekli.', boardRejectedBudget: 'Yönetim talebi reddetti: kulüp bütçesi yetersiz.', boardRejectedTrust: 'Yönetim talebi reddetti: güven seviyesi çok düşük.',
  staffProgramTitle: 'Haftalık Takım Antrenman Programı',
  staffProgramSub: 'Seçtiğin antrenman odağı oyuncuların gelişim hızını, form artışını ve sakatlık riskini doğrudan etkiler.',
  staffSquadTitle: 'Teknik Ekip Kadrosu', staffMarketTitle: 'Antrenör Piyasası',
  newsPaperBrand: 'SPOR GAZETESİ', newsPreEd: 'MAÇ ÖNÜ ÖZEL BASKI', newsPostEd: 'MAÇ SONU ÖZEL BASKI',
  newsLegendCol: 'KULÜP EFSANESİNİN KÖŞESİ', newsSecondCol: 'CAMİADAN İKİNCİ YORUM',
  newsFanPulse: 'TRİBÜN VE TARAFTAR NABZI', newsCloseBtn: 'Gazeteyi Kapat', newsKickoffBtn: 'Gazeteyi Katla & Maça Çık',
  dbTitle: 'Veri Bankası', dbLeagues: 'Ligler', dbEuroCups: 'Avrupa Kupaları', dbWorldCup: 'Dünya Kupası', dbEuroChamp: 'Avrupa Şampiyonası', dbNationalPlayers: 'Milli Oyuncular',
  dbCallupsTitle: 'Milli Takıma Giden Oyuncularımız', dbNoCallups: 'Henüz milli maç raporu yok. Eleme aralarında davet edilen oyuncuların dakika, gol ve asist istatistikleri burada görünür.',
  dbQualStage: 'Eleme Grupları (Sezon İçi)', dbQualFixtures: 'Grup Maçları & Fikstür', dbFinalsHistory: 'Final Turnuvası & Şampiyonlar',
  dbNextCycle: 'Aktif Takvim: {kind} {year} • 2 yılda bir dönüşümlü (4 yıllık döngü)', dbNoFinalsYet: 'Bu turnuvanın final etabı henüz oynanmadı ({year} yazında oynanacak).',
  dbNoPlayersYet: 'Bu ligdeki kulüplerde henüz oyuncu kaydı bulunmuyor.', dbGroupWord: 'Grup', dbKnockout: 'Eleme Turu', dbTeamsWord: 'Takım', dbMatchdayWord: 'Maç Günü',
  fixHome: 'Ev', fixAway: 'Dep', fixLeagueTag: 'Lig', fixWeekShort: 'H',
  secFixtures: 'Fikstür', fixPrevWeek: 'Geçmiş Hafta', fixThisWeek: 'Bu Hafta', fixNextWeek: 'Gelecek Hafta', fixWeekN: 'Hafta {n}', fixEarlier: '◀ Önceki', fixLater: 'Sonraki ▶', fixBackNow: 'Bu Haftaya Dön', fixNoMatches: 'Bu hafta maç yok',
  careerMuseum: 'Kupa Müzesi', careerMuseumEmpty: 'Henüz kazanılmış kupa yok. Lig, Ulusal Kupa ve Kıta Kupası zaferlerin burada sergilenecek.',
  careerOffers: 'Menajerlik İş Teklifleri', careerOffersEmpty: 'Sezon sonunda menajerlik yıldız seviyene ve başarılarına göre kulüplerden teklifler gelecektir.',
  careerStarLevel: 'Menajer Yıldızı', careerAcceptJob: 'Teklifi Kabul Et',
  wkUnit: 'hf', kCurrency: 'B€',
};

const EN_UI: UiDict = {
  themeTitle: 'Choose Theme', themeSub: 'Pick how the game looks. You can change it later from the main menu.',
  themeDark: 'Dark Theme', themeLight: 'Light Theme', themeDarkDesc: 'Easy on the eyes at night and in low light.',
  themeLightDesc: 'Bright, clean look for daytime.', themeBtn: 'Theme',
  squadSync: 'Updating squads...', squadSyncSub: 'Downloading the latest team squads.',
  selectLangTitle: 'Select Language', selectLangSub: 'Choose your language to begin Football Team Leader.', changeLang: 'Language', loading: 'Loading...',
  profileTitle: 'Career Profile', profileSub: 'Set up your manager identity and continue to team selection.', firstNameLbl: 'First Name', lastNameLbl: 'Last Name', ageLbl: 'Age (18–75)', nationalityLbl: 'Nationality', continueBtn: 'Continue →',
  quickContinue: 'QUICK RESUME', savedSlots: 'Saved Career Slots', slotWord: 'Slot', emptySlot: 'Empty save slot', newCareer: 'New Career',
  loadBtn: 'Load', deleteBtn: 'Delete', confirmDel: 'Yes, Delete', cancelBtn: 'Cancel',
  mainMenu: 'Main Menu', saveBtn: 'Save', chooseLeague: 'Which league will you manage in?', chooseTeam: 'Select your club',
  backToLeagues: 'Back to leagues', showSquad: 'View Squad', hideSquad: 'Hide squad', startWithClub: 'Start career with',
  tabHome: 'Home', tabLeague: 'League', tabEuro: 'Europe', tabCup: 'National Cup', tabPlan: 'Game Plan', tabSquad: 'Squad',
  tabBoard: 'Board', tabStaff: 'Staff & Training', tabAcademy: 'Academy', tabTransfer: 'Transfers',
  tabFixture: 'Fixtures', tabDataBank: 'Data Bank', tabCareer: 'Career', tabNews: 'News',
  playWeek: 'Play Matchday', playCup: 'Play Cup Match', oppAnalysis: 'Scout Opponent', advanceBreakBtn: 'Advance Transfer Week',
  intlBreakBanner: 'International Break (Leagues Paused)', intlBreakPlayBtn: 'Simulate International Break',
  intlBreakDesc: 'Qualifiers are underway. Minutes, goals and assists of your called-up players will be reported right after.',
  secTable: 'Standings', secGoals: 'Top Scorers', secAssists: 'Top Assists', secCup: 'Cup & Fixtures', secCoeff: 'Country Coefficients',
  secForm: 'Formation', secTactics: 'Tactics', secRoles: 'Team Roles',
  autoXI: 'Auto Best XI', autoBtn: 'Auto', pressLabel: 'Pressing',
  livePause: 'Pause', liveResume: 'Resume', liveSubs: 'Subs', liveTactics: 'Tactics', liveSkip: 'Skip to Full-Time', liveContinue: 'Continue',
  livePoss: 'Possession', liveShots: 'Shots (On Target)', livePasses: 'Passes', livePassAcc: 'Pass Accuracy', liveBigChances: 'Big Chances', liveCorners: 'Corners', liveBench: 'Bench', liveMotm: 'MAN OF THE MATCH',
  sqForSale: 'For Sale', sqForLoan: 'For Loan', sqLoanedOut: 'Loaned Out', sqLoanedIn: 'Loaned In',
  sqPutSale: 'List for Sale', sqOnSale: 'On Sale ✓', sqPutLoan: 'List for Loan', sqOnLoan: 'On Loan ✓',
  sqSendAcademy: 'Send to Academy (<20)', sqPersuade: 'Persuade', sqRetire: 'Retire', sqBuyOption: 'Buy Option', sqRenew: 'Renew +2Y',
  statApps: 'Apps', statGoals: 'Goals', statAssists: 'Assists', statEff: 'Eff', statInj: 'Inj', statBan: 'Ban',
  trAll: 'All', trSale: 'For Sale', trLoan: 'For Loan', trFree: 'Free Agents', trScoutBtn: 'Send Scouts (2.0 M€)', trFootAll: 'Foot: All', trOfferBtn: 'Send Offer',
  trSummerPre: 'Summer Transfer Window (Pre-Season • {bw} wk)', trSummerPreDesc: '{bw} pre-season transfer week(s) + first 2 matchdays open.',
  trSummerRem: 'Summer Transfer Window ({rem} matchdays left)', trSummerRemDesc: 'Window closes after Matchday 2.',
  trWinterMid: 'Winter Transfer Window (Mid-Season • 2/3)', trWinterMidDesc: '1-week winter break. Closes after Matchday {w}.',
  trWinterStart: 'Winter Transfer Window (1/3)', trWinterStartDesc: 'Matchday {w} started. 1-week winter break follows this match.',
  trWinterLast: 'Winter Transfer Window (Final Week • 3/3)', trWinterLastDesc: 'Window closes after Matchday {w}.',
  trClosed: 'Transfer Window Closed', trClosedWinter: 'Winter window opens on Matchday {w}. Only free agents can be signed for now.',
  trClosedSummer: 'Summer window opens at season end. Only free agents can be signed for now.',
  acadTitle: 'Youth Academy • Level',
  acadCapRule: 'Capacity: {used}/{cap} • Youths develop ages 16–19; at age 20 they must be promoted or released.',
  acadTierRule: 'Lv 5: 2x 90+ Pot, 2x 85-89 Pot, 4x 80-84 Pot, 7x Avg • Lv 4: up to 85-89 Pot.',
  acadTrainRule: 'Special training (0.5 M€) is available once per week; reaching 100% grants +1 OVR.',
  acadAge20Title: 'Age 20 Alert — Promote to First Team?', acadAge20Sub: 'Reached academy age limit (20). Promote now or they become a free agent.',
  acadUpgradeBtn: 'Upgrade', acadScoutBtn: 'Scout Youth (1.5 M€)',
  acadTrainBtn: 'Special Train (0.5 M€)', acadTrainedDone: 'Trained This Week', acadPromoteBtn: 'Promote (Free)', acadReleaseBtn: 'Release',
  acadAge20Promote: 'Promote', acadAge20Release: 'Release Free',
  acadValueWage: 'Value {val} • Wage {wage}/{wk}', acadDevLabel: 'Dev', acadPotLabel: 'Potential',
  boardTrustLabel: 'Board Confidence',
  boardRuleWindow: 'Window Rule: 1 request per category each transfer window; quotas reset on the next window.',
  boardRuleCriteria: 'Approval/Rejection: Based on club budget, manager reputation & trust. Rejections cost -3 to -4 trust.',
  boardRuleImpact: 'Trust, Rep & Budget Impact: Results, trophies & transfers shift trust; facility approvals add +2/+3 trust.',
  boardAcadCard: 'Upgrade Youth Academy', boardAcadDesc: 'Raises youth intake quality and max potential ceiling. Approval: +2 trust.',
  boardTrainCard: 'Upgrade Training Facility', boardTrainDesc: 'Boosts weekly player development speed by +6% per level. Approval: +2 trust.',
  boardStadCard: 'Expand Stadium', boardStadDesc: 'Adds +0.35 M€/wk matchday income per level (Lv 3+ requires 58+ rep). Approval: +3 trust.',
  boardBudgetCard: 'Request Transfer & Wage Budget', boardBudgetDesc: 'Injects +6.0 M€ (or +12.0 M€ at high rep/trust) into club funds. Approval costs -2 trust.',
  boardUsed: 'Used This Window', boardMax: 'Max Level (5/5)', boardBudgetBtn: 'Request Transfer & Wage Budget',
  boardApprovedLvl: 'Request approved! New level: {lvl}', boardBudgetAdded: 'Budget request approved! +{amt} added.',
  boardRejectedRep: 'Board rejected: requires at least {req} reputation.', boardRejectedBudget: 'Board rejected: insufficient club budget.', boardRejectedTrust: 'Board rejected: board trust too low.',
  staffProgramTitle: 'Weekly Team Training Program',
  staffProgramSub: 'Your training focus directly impacts weekly development speed, form gains, and injury risk.',
  staffSquadTitle: 'Coaching Staff', staffMarketTitle: 'Coach Market',
  newsPaperBrand: 'THE SPORTS CHRONICLE', newsPreEd: 'PRE-MATCH SPECIAL EDITION', newsPostEd: 'POST-MATCH SPECIAL EDITION',
  newsLegendCol: 'CLUB LEGEND COLUMN', newsSecondCol: 'SECOND VOICE FROM THE CLUB',
  newsFanPulse: 'TERRACE & SUPPORTERS PULSE', newsCloseBtn: 'Close Newspaper', newsKickoffBtn: 'Fold Paper & Kick Off',
  dbTitle: 'Data Bank', dbLeagues: 'Leagues', dbEuroCups: 'European Cups', dbWorldCup: 'World Cup', dbEuroChamp: 'Euro Championship', dbNationalPlayers: 'National Players',
  dbCallupsTitle: 'Called-Up Squad Players', dbNoCallups: 'No international reports yet. Called-up players’ minutes, goals and assists will appear here after breaks.',
  dbQualStage: 'Qualifying Groups (In-Season)', dbQualFixtures: 'Group Matches & Fixtures', dbFinalsHistory: 'Finals & Past Champions',
  dbNextCycle: 'Active Cycle: {kind} {year} • Alternating every 2 years (4-year cycle)', dbNoFinalsYet: 'Finals not played yet (scheduled for summer {year}).',
  dbNoPlayersYet: 'No players registered in this league yet.', dbGroupWord: 'Group', dbKnockout: 'Knockout Stage', dbTeamsWord: 'Teams', dbMatchdayWord: 'Matchday',
  fixHome: 'Home', fixAway: 'Away', fixLeagueTag: 'League', fixWeekShort: 'W',
  secFixtures: 'Fixtures', fixPrevWeek: 'Last Week', fixThisWeek: 'This Week', fixNextWeek: 'Next Week', fixWeekN: 'Week {n}', fixEarlier: '◀ Earlier', fixLater: 'Later ▶', fixBackNow: 'Back to This Week', fixNoMatches: 'No matches this week',
  careerMuseum: 'Trophy Cabinet', careerMuseumEmpty: 'No trophies won yet. League, National Cup and Continental titles will be displayed here.',
  careerOffers: 'Managerial Job Offers', careerOffersEmpty: 'Job offers arrive at the end of each season based on your manager star rating and achievements.',
  careerStarLevel: 'Manager Rating', careerAcceptJob: 'Accept Job Offer',
  wkUnit: 'wk', kCurrency: 'K€',
};

const PARTIAL_UI: Record<LangCode, Partial<UiDict>> = {
  tr: TR_UI,
  en: EN_UI,
  es: {
    selectLangTitle: 'Seleccionar Idioma', selectLangSub: 'Elige tu idioma para empezar Football Team Leader.', changeLang: 'Idioma', loading: 'Cargando...',
    profileTitle: 'Perfil de Carrera', profileSub: 'Crea tu identidad de mánager y pasa a elegir equipo.', firstNameLbl: 'Nombre', lastNameLbl: 'Apellido', ageLbl: 'Edad (18–75)', nationalityLbl: 'Nacionalidad', continueBtn: 'Continuar →',
    quickContinue: 'CONTINUAR RÁPIDO', savedSlots: 'Ranuras de Carrera Guardadas', slotWord: 'Ranura', emptySlot: 'Ranura vacía', newCareer: 'Nueva Carrera',
    loadBtn: 'Cargar', deleteBtn: 'Eliminar', confirmDel: 'Sí, Eliminar', cancelBtn: 'Cancelar', mainMenu: 'Menú Principal', saveBtn: 'Guardar',
    chooseLeague: '¿En qué liga dirigirás?', chooseTeam: 'Elige tu club', backToLeagues: 'Volver a ligas', showSquad: 'Ver plantilla', hideSquad: 'Ocultar plantilla', startWithClub: 'Empezar carrera con',
    tabLeague: 'Liga', tabEuro: 'Europa', tabCup: 'Copa', tabPlan: 'Plan de Juego', tabSquad: 'Plantilla', tabBoard: 'Directiva', tabStaff: 'Cuerpo Técnico',
    tabAcademy: 'Cantera', tabTransfer: 'Fichajes', tabFixture: 'Calendario', tabDataBank: 'Banco de Datos', tabCareer: 'Carrera', tabNews: 'Noticias',
    playWeek: 'Jugar Jornada', playCup: 'Jugar Copa', oppAnalysis: 'Analizar Rival', advanceBreakBtn: 'Avanzar Semana de Fichajes',
    intlBreakBanner: 'Parón Internacional (Ligas en Pausa)', intlBreakPlayBtn: 'Simular Parón Internacional',
    intlBreakDesc: 'Las clasificatorias están en marcha. Los minutos, goles y asistencias de tus convocados aparecerán después.',
    secTable: 'Clasificación', secGoals: 'Goleadores', secAssists: 'Asistencias', secCup: 'Copa y Calendario', secCoeff: 'Coeficientes de País',
    secForm: 'Formación', secTactics: 'Tácticas', secRoles: 'Roles del Equipo', autoXI: 'Mejor XI Automático', autoBtn: 'Auto', pressLabel: 'Presión',
    livePause: 'Pausa', liveResume: 'Seguir', liveSubs: 'Cambios', liveTactics: 'Táctica', liveSkip: 'Saltar al Final', liveContinue: 'Continuar',
    livePoss: 'Posesión', liveShots: 'Tiros (A Puerta)', livePasses: 'Pases', livePassAcc: 'Precisión de Pase', liveBigChances: 'Ocasiones Claras', liveCorners: 'Córners', liveBench: 'Banquillo', liveMotm: 'MVP DEL PARTIDO',
    sqForSale: 'En Venta', sqForLoan: 'Cedible', sqLoanedOut: 'Cedidos', sqLoanedIn: 'A Préstamo',
    sqPutSale: 'Poner en Venta', sqOnSale: 'En Venta ✓', sqPutLoan: 'Poner en Cesión', sqOnLoan: 'En Cesión ✓',
    sqSendAcademy: 'Enviar a Cantera (<20)', sqPersuade: 'Convencer', sqRetire: 'Retirar', sqBuyOption: 'Opción de Compra', sqRenew: 'Renovar +2A',
    statApps: 'PJ', statGoals: 'Goles', statAssists: 'Asist.', statEff: 'Efec.', statInj: 'Les.', statBan: 'Sanc.',
    trAll: 'Todos', trSale: 'En Venta', trLoan: 'Cesión', trFree: 'Libres', trScoutBtn: 'Enviar Ojeadores (2.0 M€)', trFootAll: 'Pie: Todos', trOfferBtn: 'Enviar Oferta',
    trSummerPre: 'Mercado de Verano (Pretemporada • {bw} sem)', trSummerPreDesc: '{bw} semana(s) de fichajes previas + primeras 2 jornadas abiertas.',
    trSummerRem: 'Mercado de Verano ({rem} jornadas restantes)', trSummerRemDesc: 'Cierra tras la Jornada 2.',
    trWinterMid: 'Mercado de Invierno (Mitad de Temporada • 2/3)', trWinterMidDesc: 'Parón invernal de 1 semana. Cierra tras la Jornada {w}.',
    trWinterStart: 'Mercado de Invierno (1/3)', trWinterStartDesc: 'Comenzó la Jornada {w}. Tras este partido hay 1 semana de parón.',
    trWinterLast: 'Mercado de Invierno (Última Semana • 3/3)', trWinterLastDesc: 'Cierra tras la Jornada {w}.',
    trClosed: 'Mercado Cerrado', trClosedWinter: 'Abre en la Jornada {w}. Solo agentes libres por ahora.', trClosedSummer: 'Abre al final de la temporada. Solo agentes libres por ahora.',
    acadTitle: 'Cantera • Nivel', acadCapRule: 'Capacidad: {used}/{cap} • Los jóvenes crecen de 16 a 19 años; a los 20 deben subir o quedar libres.',
    acadTierRule: 'Nv 5: 2x 90+ Pot, 2x 85-89 Pot, 4x 80-84 Pot, 7x Promedio • Nv 4: hasta 85-89 Pot.',
    acadTrainRule: 'Entrenamiento especial (0.5 M€) 1 vez/semana; al llegar al 100% suma +1 GRL.',
    acadAge20Title: 'Alerta 20 Años — ¿Subir al Primer Equipo?', acadAge20Sub: 'Alcanzó el límite de edad de cantera (20). Súbelo o quedará libre.',
    acadUpgradeBtn: 'Mejorar', acadScoutBtn: 'Buscar Canterano (1.5 M€)', acadTrainBtn: 'Entreno Especial (0.5 M€)', acadTrainedDone: 'Entrenado',
    acadPromoteBtn: 'Subir (Gratis)', acadReleaseBtn: 'Liberar', acadAge20Promote: 'Subir al Equipo', acadAge20Release: 'Dejar Libre',
    acadValueWage: 'Valor {val} • Sueldo {wage}/{wk}', acadDevLabel: 'Progreso', acadPotLabel: 'Potencial',
    boardTrustLabel: 'Confianza Directiva',
    boardRuleWindow: 'Regla de Ventana: 1 solicitud por categoría en cada mercado; se reinicia en la siguiente ventana.',
    boardRuleCriteria: 'Aprobación/Rechazo: Según presupuesto, reputación y confianza. Rechazar cuesta -3 a -4 de confianza.',
    boardRuleImpact: 'Impacto: Resultados, trofeos y fichajes mueven la confianza; mejoras suman +2/+3.',
    boardAcadCard: 'Mejorar Cantera', boardAcadDesc: 'Sube la calidad de captación y el techo de potencial. Aprobación: +2 confianza.',
    boardTrainCard: 'Mejorar Instalaciones', boardTrainDesc: 'Aumenta la velocidad de crecimiento semanal un +6% por nivel. Aprobación: +2 confianza.',
    boardStadCard: 'Ampliar Estadio', boardStadDesc: 'Añade +0.35 M€/sem por nivel (Nv 3+ exige 58+ reputación). Aprobación: +3 confianza.',
    boardBudgetCard: 'Solicitar Presupuesto', boardBudgetDesc: 'Aporta +6.0 M€ (o +12.0 M€ con alta rep/confianza). Aprobar cuesta -2 confianza.',
    boardUsed: 'Usado este Mercado', boardMax: 'Máximo (5/5)', boardBudgetBtn: 'Solicitar Presupuesto',
    boardApprovedLvl: '¡Solicitud aprobada! Nuevo nivel: {lvl}', boardBudgetAdded: '¡Presupuesto aprobado! +{amt} añadidos.',
    boardRejectedRep: 'Directiva rechaza: se requieren {req} de reputación.', boardRejectedBudget: 'Directiva rechaza: presupuesto insuficiente.', boardRejectedTrust: 'Directiva rechaza: confianza muy baja.',
    staffProgramTitle: 'Programa Semanal de Entrenamiento', staffProgramSub: 'El enfoque elegido afecta crecimiento, forma y riesgo de lesión.',
    staffSquadTitle: 'Cuerpo Técnico', staffMarketTitle: 'Mercado de Técnicos',
    newsPaperBrand: 'DIARIO DEPORTIVO', newsPreEd: 'EDICIÓN PREVIA', newsPostEd: 'EDICIÓN POST-PARTIDO', newsLegendCol: 'COLUMNA DE LA LEYENDA',
    newsSecondCol: 'SEGUNDA OPINIÓN DEL CLUB', newsFanPulse: 'PULSO DE LA AFICIÓN', newsCloseBtn: 'Cerrar Periódico', newsKickoffBtn: 'Ir al Partido',
    dbTitle: 'Banco de Datos', dbLeagues: 'Ligas', dbEuroCups: 'Copas Europeas', dbWorldCup: 'Copa del Mundo', dbEuroChamp: 'Eurocopa', dbNationalPlayers: 'Internacionales',
    dbCallupsTitle: 'Jugadores Convocados', dbNoCallups: 'Aún no hay informes internacionales.', dbQualStage: 'Grupos de Clasificación', dbQualFixtures: 'Partidos del Grupo',
    dbFinalsHistory: 'Fase Final y Campeones', dbNextCycle: 'Ciclo Activo: {kind} {year} • Alterna cada 2 años (ciclo de 4 años)',
    dbNoFinalsYet: 'Fase final aún no disputada (prevista para verano de {year}).', dbNoPlayersYet: 'No hay jugadores registrados en esta liga.',
    dbGroupWord: 'Grupo', dbKnockout: 'Eliminatorias', dbTeamsWord: 'Equipos', dbMatchdayWord: 'Jornada',
    fixHome: 'Loc', fixAway: 'Vis', fixLeagueTag: 'Liga', fixWeekShort: 'J',
    careerMuseum: 'Museo de Trofeos', careerMuseumEmpty: 'Aún no hay trofeos ganados.', careerOffers: 'Ofertas de Trabajo', careerOffersEmpty: 'Las ofertas llegan al final de temporada.',
    careerStarLevel: 'Nivel de Mánager', careerAcceptJob: 'Aceptar Oferta',
    wkUnit: 'sem', kCurrency: 'K€',
  },
  pt: {
    selectLangTitle: 'Selecionar Idioma', selectLangSub: 'Escolha o idioma para iniciar Football Team Leader.', changeLang: 'Idioma', loading: 'A carregar...',
    profileTitle: 'Perfil de Carreira', profileSub: 'Crie a sua identidade de treinador e avance para a escolha de clube.', firstNameLbl: 'Nome', lastNameLbl: 'Apelido', ageLbl: 'Idade (18–75)', nationalityLbl: 'Nacionalidade', continueBtn: 'Continuar →',
    quickContinue: 'CONTINUAR RÁPIDO', savedSlots: 'Espaços de Carreira', slotWord: 'Espaço', emptySlot: 'Espaço vazio', newCareer: 'Nova Carreira',
    loadBtn: 'Carregar', deleteBtn: 'Eliminar', confirmDel: 'Sim, Eliminar', cancelBtn: 'Cancelar', mainMenu: 'Menu Principal', saveBtn: 'Guardar',
    chooseLeague: 'Em que liga vais treinar?', chooseTeam: 'Escolhe o teu clube', backToLeagues: 'Voltar às ligas', showSquad: 'Ver plantel', hideSquad: 'Ocultar plantel', startWithClub: 'Começar carreira com',
    tabLeague: 'Liga', tabEuro: 'Europa', tabCup: 'Taça Nacional', tabPlan: 'Plano de Jogo', tabSquad: 'Plantel', tabBoard: 'Direção', tabStaff: 'Equipa Técnica',
    tabAcademy: 'Formação', tabTransfer: 'Mercado', tabFixture: 'Calendário', tabDataBank: 'Banco de Dados', tabCareer: 'Carreira', tabNews: 'Notícias',
    playWeek: 'Jogar Jornada', playCup: 'Jogar Taça', oppAnalysis: 'Analisar Adversário', advanceBreakBtn: 'Avançar Semana de Mercado',
    intlBreakBanner: 'Pausa Internacional (Ligas em Pausa)', intlBreakPlayBtn: 'Simular Pausa Internacional',
    intlBreakDesc: 'Qualificações em curso. Minutos, golos e assistências dos convocados surgem após os jogos.',
    secTable: 'Classificação', secGoals: 'Melhores Marcadores', secAssists: 'Assistências', secCup: 'Taça e Calendário', secCoeff: 'Coeficientes de País',
    secForm: 'Formação', secTactics: 'Táticas', secRoles: 'Funções da Equipa', autoXI: 'Melhor XI Auto', autoBtn: 'Auto', pressLabel: 'Pressão',
    livePause: 'Pausar', liveResume: 'Retomar', liveSubs: 'Substituições', liveTactics: 'Tática', liveSkip: 'Ir para o Fim', liveContinue: 'Continuar',
    livePoss: 'Posse', liveShots: 'Remates (Enquadrados)', livePasses: 'Passes', livePassAcc: 'Precisão de Passe', liveBigChances: 'Grandes Ocasiões', liveCorners: 'Cantos', liveBench: 'Banco', liveMotm: 'HOMEM DO JOGO',
    sqForSale: 'À Venda', sqForLoan: 'Empréstimo', sqLoanedOut: 'Emprestados', sqLoanedIn: 'Recebidos',
    sqPutSale: 'Pôr à Venda', sqOnSale: 'À Venda ✓', sqPutLoan: 'Pôr para Empréstimo', sqOnLoan: 'Para Empréstimo ✓',
    sqSendAcademy: 'Enviar para Formação (<20)', sqPersuade: 'Convencer', sqRetire: 'Retirar', sqBuyOption: 'Opção de Compra', sqRenew: 'Renovar +2A',
    statApps: 'Jogos', statGoals: 'Golos', statAssists: 'Assist.', statEff: 'Efec.', statInj: 'Les.', statBan: 'Susp.',
    trAll: 'Todos', trSale: 'À Venda', trLoan: 'Empréstimo', trFree: 'Livres', trScoutBtn: 'Enviar Olheiros (2.0 M€)', trFootAll: 'Pé: Todos', trOfferBtn: 'Enviar Proposta',
    trSummerPre: 'Mercado de Verão (Pré-Época • {bw} sem)', trSummerPreDesc: '{bw} semana(s) de mercado + primeiras 2 jornadas abertas.',
    trSummerRem: 'Mercado de Verão ({rem} jornadas restantes)', trSummerRemDesc: 'Fecha após a 2.ª jornada.',
    trWinterMid: 'Mercado de Inverno (Meio da Época • 2/3)', trWinterMidDesc: 'Pausa de 1 semana. Fecha após a jornada {w}.',
    trWinterStart: 'Mercado de Inverno (1/3)', trWinterStartDesc: 'Jornada {w} iniciada. Segue-se 1 semana de pausa.',
    trWinterLast: 'Mercado de Inverno (Última Semana • 3/3)', trWinterLastDesc: 'Fecha após a jornada {w}.',
    trClosed: 'Mercado Fechado', trClosedWinter: 'Abre na jornada {w}. Apenas jogadores livres por agora.', trClosedSummer: 'Abre no fim da época. Apenas jogadores livres por agora.',
    acadTitle: 'Academia • Nível', acadCapRule: 'Capacidade: {used}/{cap} • Jovens evoluem dos 16 aos 19; aos 20 sobem ou saem livres.',
    acadTierRule: 'Nv 5: 2x 90+ Pot, 2x 85-89 Pot, 4x 80-84 Pot, 7x Médio • Nv 4: até 85-89 Pot.',
    acadTrainRule: 'Treino especial (0.5 M€) 1x/semana; ao atingir 100% ganha +1 GER.',
    acadAge20Title: 'Alerta 20 Anos — Promover à Equipa Principal?', acadAge20Sub: 'Atingiu o limite de idade (20). Promova ou fica livre.',
    acadUpgradeBtn: 'Melhorar', acadScoutBtn: 'Procurar Jovem (1.5 M€)', acadTrainBtn: 'Treino Especial (0.5 M€)', acadTrainedDone: 'Treinado',
    acadPromoteBtn: 'Promover (Grátis)', acadReleaseBtn: 'Dispensar', acadAge20Promote: 'Promover', acadAge20Release: 'Dispensar Livre',
    acadValueWage: 'Valor {val} • Salário {wage}/{wk}', acadDevLabel: 'Evolução', acadPotLabel: 'Potencial',
    boardTrustLabel: 'Confiança da Direção',
    boardRuleWindow: 'Regra da Janela: 1 pedido por categoria por janela; reinicia na janela seguinte.',
    boardRuleCriteria: 'Aprovação/Recusa: Baseada no orçamento, reputação e confiança. Recusas custam -3 a -4 confiança.',
    boardRuleImpact: 'Impacto: Resultados, troféus e transferências alteram a confiança; instalações dão +2/+3.',
    boardAcadCard: 'Melhorar Academia', boardAcadDesc: 'Melhora a captação e o teto de potencial. Aprovação: +2 confiança.',
    boardTrainCard: 'Melhorar Treino', boardTrainDesc: 'Aumenta a evolução semanal em +6% por nível. Aprovação: +2 confiança.',
    boardStadCard: 'Ampliar Estádio', boardStadDesc: 'Adiciona +0.35 M€/sem por nível (Nv 3+ exige 58+ reputação). Aprovação: +3 confiança.',
    boardBudgetCard: 'Pedir Orçamento', boardBudgetDesc: 'Injeta +6.0 M€ (ou +12.0 M€ com alta rep/confiança). Aprovação custa -2 confiança.',
    boardUsed: 'Usado Nesta Janela', boardMax: 'Máximo (5/5)', boardBudgetBtn: 'Pedir Orçamento',
    boardApprovedLvl: 'Pedido aprovado! Novo nível: {lvl}', boardBudgetAdded: 'Orçamento aprovado! +{amt} adicionados.',
    boardRejectedRep: 'Direção recusou: exige {req} de reputação.', boardRejectedBudget: 'Direção recusou: orçamento insuficiente.', boardRejectedTrust: 'Direção recusou: confiança muito baixa.',
    staffProgramTitle: 'Treino Semanal', staffProgramSub: 'O foco escolhido afeta evolução, forma e risco de lesão.',
    staffSquadTitle: 'Equipa Técnica', staffMarketTitle: 'Mercado de Treinadores',
    newsPaperBrand: 'JORNAL DESPORTIVO', newsPreEd: 'ANTEVISÃO ESPECIAL', newsPostEd: 'EDIÇÃO ESPECIAL', newsLegendCol: 'OPINIÃO DA LENDA',
    newsSecondCol: 'SEGUNDA VOZ DO CLUBE', newsFanPulse: 'REAÇÃO DOS ADEPTOS', newsCloseBtn: 'Fechar Jornal', newsKickoffBtn: 'Entrar em Campo',
    dbTitle: 'Banco de Dados', dbLeagues: 'Ligas', dbEuroCups: 'Taças Europeias', dbWorldCup: 'Mundial', dbEuroChamp: 'Europeu', dbNationalPlayers: 'Internacionais',
    dbCallupsTitle: 'Jogadores Convocados', dbNoCallups: 'Ainda sem relatórios internacionais.', dbQualStage: 'Grupos de Qualificação', dbQualFixtures: 'Jogos do Grupo',
    dbFinalsHistory: 'Fase Final e Campeões', dbNextCycle: 'Ciclo Ativo: {kind} {year} • Alterna a cada 2 anos (ciclo de 4 anos)',
    dbNoFinalsYet: 'Fase final ainda não disputada (prevista para o verão de {year}).', dbNoPlayersYet: 'Sem jogadores registados nesta liga.',
    dbGroupWord: 'Grupo', dbKnockout: 'Eliminatórias', dbTeamsWord: 'Equipas', dbMatchdayWord: 'Jornada',
    fixHome: 'Casa', fixAway: 'Fora', fixLeagueTag: 'Liga', fixWeekShort: 'J',
    careerMuseum: 'Museu de Troféus', careerMuseumEmpty: 'Ainda sem troféus conquistados.', careerOffers: 'Propostas de Trabalho', careerOffersEmpty: 'As propostas chegam no fim da época.',
    careerStarLevel: 'Nível de Treinador', careerAcceptJob: 'Aceitar Proposta',
    wkUnit: 'sem', kCurrency: 'K€',
  },
  de: {
    selectLangTitle: 'Sprache wählen', selectLangSub: 'Wähle deine Sprache für Football Team Leader.', changeLang: 'Sprache', loading: 'Wird geladen...',
    profileTitle: 'Karriereprofil', profileSub: 'Erstelle dein Trainerprofil und gehe zur Vereinswahl.', firstNameLbl: 'Vorname', lastNameLbl: 'Nachname', ageLbl: 'Alter (18–75)', nationalityLbl: 'Nationalität', continueBtn: 'Weiter →',
    quickContinue: 'SCHNELL FORTSETZEN', savedSlots: 'Gespeicherte Karrieren', slotWord: 'Platz', emptySlot: 'Leerer Platz', newCareer: 'Neue Karriere',
    loadBtn: 'Laden', deleteBtn: 'Löschen', confirmDel: 'Ja, Löschen', cancelBtn: 'Abbrechen', mainMenu: 'Hauptmenü', saveBtn: 'Speichern',
    chooseLeague: 'Welche Liga möchtest du trainieren?', chooseTeam: 'Verein wählen', backToLeagues: 'Zurück zu Ligen', showSquad: 'Kader ansehen', hideSquad: 'Kader ausblenden', startWithClub: 'Karriere starten mit',
    tabLeague: 'Liga', tabEuro: 'Europa', tabCup: 'Pokal', tabPlan: 'Spielplan', tabSquad: 'Kader', tabBoard: 'Vorstand', tabStaff: 'Trainerstab',
    tabAcademy: 'Jugend', tabTransfer: 'Transfers', tabFixture: 'Spielplan', tabDataBank: 'Datenbank', tabCareer: 'Karriere', tabNews: 'News',
    playWeek: 'Spieltag spielen', playCup: 'Pokalspiel', oppAnalysis: 'Gegneranalyse', advanceBreakBtn: 'Transferwoche vorrücken',
    intlBreakBanner: 'Länderspielpause', intlBreakPlayBtn: 'Länderspielpause simulieren',
    intlBreakDesc: 'Qualifikationsspiele laufen. Minuten, Tore und Vorlagen deiner Nationalspieler folgen danach.',
    secTable: 'Tabelle', secGoals: 'Torjäger', secAssists: 'Vorlagen', secCup: 'Pokal & Spiele', secCoeff: 'Länderkoeffizienten',
    secForm: 'Formation', secTactics: 'Taktik', secRoles: 'Teamrollen', autoXI: 'Beste Elf Auto', autoBtn: 'Auto', pressLabel: 'Pressing',
    livePause: 'Pause', liveResume: 'Weiter', liveSubs: 'Wechsel', liveTactics: 'Taktik', liveSkip: 'Zum Abpfiff', liveContinue: 'Weiter',
    livePoss: 'Ballbesitz', liveShots: 'Schüsse (Auf Tor)', livePasses: 'Pässe', livePassAcc: 'Passquote', liveBigChances: 'Großchancen', liveCorners: 'Ecken', liveBench: 'Bank', liveMotm: 'SPIELER DES SPIELS',
    sqForSale: 'Zum Verkauf', sqForLoan: 'Leihliste', sqLoanedOut: 'Verliehen', sqLoanedIn: 'Geliehen',
    sqPutSale: 'Auf Verkaufsliste', sqOnSale: 'Verkaufsliste ✓', sqPutLoan: 'Auf Leihliste', sqOnLoan: 'Leihliste ✓',
    sqSendAcademy: 'In Jugend senden (<20)', sqPersuade: 'Überzeugen', sqRetire: 'Karriereende', sqBuyOption: 'Kaufoption', sqRenew: 'Verlängern +2J',
    statApps: 'Sp.', statGoals: 'Tore', statAssists: 'Vorl.', statEff: 'Eff.', statInj: 'Verl.', statBan: 'Gesp.',
    trAll: 'Alle', trSale: 'Verkauf', trLoan: 'Leihe', trFree: 'Vereinslos', trScoutBtn: 'Scouts senden (2.0 M€)', trFootAll: 'Fuß: Alle', trOfferBtn: 'Angebot senden',
    trSummerPre: 'Sommertransferfenster (Vorbereitung • {bw} Wo)', trSummerPreDesc: '{bw} Transferwoche(n) + erste 2 Spieltage offen.',
    trSummerRem: 'Sommertransferfenster ({rem} Spieltage übrig)', trSummerRemDesc: 'Schließt nach Spieltag 2.',
    trWinterMid: 'Wintertransferfenster (Winterpause • 2/3)', trWinterMidDesc: '1 Woche Pause. Schließt nach Spieltag {w}.',
    trWinterStart: 'Wintertransferfenster (1/3)', trWinterStartDesc: 'Spieltag {w} gestartet. Danach 1 Woche Pause.',
    trWinterLast: 'Wintertransferfenster (Letzte Woche • 3/3)', trWinterLastDesc: 'Schließt nach Spieltag {w}.',
    trClosed: 'Transferfenster geschlossen', trClosedWinter: 'Öffnet an Spieltag {w}. Vorerst nur Vereinslose.', trClosedSummer: 'Öffnet am Saisonende. Vorerst nur Vereinslose.',
    acadTitle: 'Jugendakademie • Stufe', acadCapRule: 'Kapazität: {used}/{cap} • Talente entwickeln sich 16–19; mit 20 hochziehen oder freigeben.',
    acadTierRule: 'St 5: 2x 90+ Pot, 2x 85-89 Pot, 4x 80-84 Pot, 7x Schnitt • St 4: bis 85-89 Pot.',
    acadTrainRule: 'Sondertraining (0.5 M€) 1x/Woche; bei 100% +1 GES.',
    acadAge20Title: '20-Jahre-Hinweis — In den Kader hochziehen?', acadAge20Sub: 'Jugendaltersgrenze (20) erreicht. Hochziehen oder ablösefrei freigeben.',
    acadUpgradeBtn: 'Ausbauen', acadScoutBtn: 'Talent suchen (1.5 M€)', acadTrainBtn: 'Sondertraining (0.5 M€)', acadTrainedDone: 'Trainiert',
    acadPromoteBtn: 'Hochziehen (Gratis)', acadReleaseBtn: 'Abgeben', acadAge20Promote: 'Hochziehen', acadAge20Release: 'Freigeben',
    acadValueWage: 'Wert {val} • Gehalt {wage}/{wk}', acadDevLabel: 'Entw.', acadPotLabel: 'Potenzial',
    boardTrustLabel: 'Vorstandsvertrauen',
    boardRuleWindow: 'Fensterregel: 1 Anfrage pro Kategorie je Transferfenster; Reset im nächsten Fenster.',
    boardRuleCriteria: 'Bewertung: Nach Budget, Reputation & Vertrauen. Ablehnung kostet -3 bis -4 Vertrauen.',
    boardRuleImpact: 'Wirkung: Ergebnisse, Titel & Transfers verändern Vertrauen; Ausbau bringt +2/+3.',
    boardAcadCard: 'Jugend ausbauen', boardAcadDesc: 'Hebt Talentqualität und Potenzialdecke. Genehmigung: +2 Vertrauen.',
    boardTrainCard: 'Trainingszentrum ausbauen', boardTrainDesc: 'Steigert wöchentliche Entwicklung um +6% je Stufe. Genehmigung: +2 Vertrauen.',
    boardStadCard: 'Stadion ausbauen', boardStadDesc: '+0.35 M€/Wo je Stufe (St 3+ ab 58 Rep). Genehmigung: +3 Vertrauen.',
    boardBudgetCard: 'Budget anfordern', boardBudgetDesc: 'Fügt +6.0 M€ (oder +12.0 M€ bei hoher Rep/Vertrauen) hinzu. Kostet -2 Vertrauen.',
    boardUsed: 'Diese Phase genutzt', boardMax: 'Maximum (5/5)', boardBudgetBtn: 'Budget anfordern',
    boardApprovedLvl: 'Genehmigt! Neue Stufe: {lvl}', boardBudgetAdded: 'Budget genehmigt! +{amt}.',
    boardRejectedRep: 'Abgelehnt: mind. {req} Reputation nötig.', boardRejectedBudget: 'Abgelehnt: Budget zu knapp.', boardRejectedTrust: 'Abgelehnt: Vertrauen zu niedrig.',
    staffProgramTitle: 'Wochentraining', staffProgramSub: 'Der Trainingsfokus beeinflusst Entwicklung, Form und Verletzungsrisiko.',
    staffSquadTitle: 'Trainerstab', staffMarketTitle: 'Trainermarkt',
    newsPaperBrand: 'SPORT ZEITUNG', newsPreEd: 'VORBERICHT SPEZIAL', newsPostEd: 'SONDERAUSGABE', newsLegendCol: 'LEGENDEN-KOLUMNE',
    newsSecondCol: 'ZWEITE STIMME AUS DEM VEREIN', newsFanPulse: 'FANSTIMME', newsCloseBtn: 'Schließen', newsKickoffBtn: 'Anpfiff',
    dbTitle: 'Datenbank', dbLeagues: 'Ligen', dbEuroCups: 'Europapokale', dbWorldCup: 'Weltmeisterschaft', dbEuroChamp: 'Europameisterschaft', dbNationalPlayers: 'Nationalspieler',
    dbCallupsTitle: 'Abgestellte Nationalspieler', dbNoCallups: 'Noch keine Länderspielberichte vorhanden.', dbQualStage: 'Qualifikationsgruppen', dbQualFixtures: 'Gruppenspiele',
    dbFinalsHistory: 'Endrunde & Meister', dbNextCycle: 'Aktiver Zyklus: {kind} {year} • Alle 2 Jahre im Wechsel (4-Jahres-Zyklus)',
    dbNoFinalsYet: 'Endrunde noch nicht gespielt (geplant für Sommer {year}).', dbNoPlayersYet: 'Keine Spieler in dieser Liga registriert.',
    dbGroupWord: 'Gruppe', dbKnockout: 'K.-o.-Runde', dbTeamsWord: 'Teams', dbMatchdayWord: 'Spieltag',
    fixHome: 'H', fixAway: 'A', fixLeagueTag: 'Liga', fixWeekShort: 'ST',
    careerMuseum: 'Trophäenschrank', careerMuseumEmpty: 'Noch keine Titel gewonnen.', careerOffers: 'Jobangebote', careerOffersEmpty: 'Angebote kommen zum Saisonende.',
    careerStarLevel: 'Trainer-Bewertung', careerAcceptJob: 'Angebot annehmen',
    wkUnit: 'Wo', kCurrency: 'T€',
  },
  ar_ma: {
    selectLangTitle: 'اختر اللغة', selectLangSub: 'اختر لغتك للبدء في Football Team Leader.', changeLang: 'اللغة', loading: 'جارٍ التحميل...',
    profileTitle: 'الملف المهني للمدرب', profileSub: 'أنشئ هويتك التدريبية ثم انتقل لاختيار الفريق.', firstNameLbl: 'الاسم الأول', lastNameLbl: 'اسم العائلة', ageLbl: 'العمر (18–75)', nationalityLbl: 'الجنسية', continueBtn: 'متابعة ←',
    quickContinue: 'متابعة سريعة', savedSlots: 'خانات الحفظ', slotWord: 'خانة', emptySlot: 'خانة فارغة', newCareer: 'مسيرة جديدة',
    loadBtn: 'تحميل', deleteBtn: 'حذف', confirmDel: 'نعم، احذف', cancelBtn: 'إلغاء', mainMenu: 'القائمة الرئيسية', saveBtn: 'حفظ',
    chooseLeague: 'في أي دوري ستدرّب؟', chooseTeam: 'اختر ناديك', backToLeagues: 'العودة للدوريات', showSquad: 'عرض التشكيلة', hideSquad: 'إخفاء التشكيلة', startWithClub: 'ابدأ المسيرة مع',
    tabLeague: 'الدوري', tabEuro: 'أوروبا', tabCup: 'الكأس', tabPlan: 'خطة اللعب', tabSquad: 'التشكيلة', tabBoard: 'الإدارة', tabStaff: 'الطاقم',
    tabAcademy: 'الأكاديمية', tabTransfer: 'الانتقالات', tabFixture: 'المباريات', tabDataBank: 'بنك البيانات', tabCareer: 'المسيرة', tabNews: 'الأخبار',
    playWeek: 'لعب الجولة', playCup: 'لعب الكأس', oppAnalysis: 'تحليل الخصم', advanceBreakBtn: 'تقديم أسبوع الانتقالات',
    intlBreakBanner: 'توقف دولي (توقف الدوريات)', intlBreakPlayBtn: 'لعب التوقف الدولي',
    intlBreakDesc: 'مباريات المنتخبات جارية. ستظهر دقائق وأهداف وتمريرات لاعبيك المستدعين بعد المباريات.',
    secTable: 'الترتيب', secGoals: 'الهدافون', secAssists: 'صناع اللعب', secCup: 'الكأس والمباريات', secCoeff: 'معاملات الدول',
    secForm: 'التشكيل', secTactics: 'التكتيكات', secRoles: 'أدوار الفريق', autoXI: 'اختيار تلقائي لأفضل 11', autoBtn: 'تلقائي', pressLabel: 'الضغط',
    livePause: 'إيقاف', liveResume: 'استئناف', liveSubs: 'التبديلات', liveTactics: 'التكتيك', liveSkip: 'تخطي للنهاية', liveContinue: 'متابعة',
    livePoss: 'الاستحواذ', liveShots: 'التسديدات (على المرمى)', livePasses: 'التمريرات', livePassAcc: 'دقة التمرير', liveBigChances: 'فرص محققة', liveCorners: 'ركنيات', liveBench: 'الاحتياط', liveMotm: 'رجل المباراة',
    sqForSale: 'للبيع', sqForLoan: 'للإعارة', sqLoanedOut: 'معارون', sqLoanedIn: 'قادمون بإعارة',
    sqPutSale: 'عرض للبيع', sqOnSale: 'معروض للبيع ✓', sqPutLoan: 'عرض للإعارة', sqOnLoan: 'معروض للإعارة ✓',
    sqSendAcademy: 'إرسال للأكاديمية (<20)', sqPersuade: 'إقناع', sqRetire: 'اعتزال', sqBuyOption: 'خيار الشراء', sqRenew: 'تجديد +2 سنة',
    statApps: 'مباراة', statGoals: 'أهداف', statAssists: 'تمريرات', statEff: 'التأثير', statInj: 'إصابة', statBan: 'إيقاف',
    trAll: 'الكل', trSale: 'للبيع', trLoan: 'للإعارة', trFree: 'لاعبون أحرار', trScoutBtn: 'إرسال الكشافين (2.0 M€)', trFootAll: 'القدم: الكل', trOfferBtn: 'إرسال عرض',
    trSummerPre: 'فترة الانتقالات الصيفية (ما قبل الموسم • {bw} أسبوع)', trSummerPreDesc: 'مفتوحة لـ {bw} أسبوع انتقالات + أول جولتين.',
    trSummerRem: 'فترة الانتقالات الصيفية (متبقي: {rem} جولات)', trSummerRemDesc: 'تُغلق بعد الجولة الثانية.',
    trWinterMid: 'فترة الانتقالات الشتوية (توقف • 2/3)', trWinterMidDesc: 'توقف أسبوع واحد. تُغلق بعد الجولة {w}.',
    trWinterStart: 'فترة الانتقالات الشتوية (1/3)', trWinterStartDesc: 'بدأت الجولة {w}. يليها توقف أسبوع واحد.',
    trWinterLast: 'فترة الانتقالات الشتوية (الأسبوع الأخير • 3/3)', trWinterLastDesc: 'تُغلق بعد الجولة {w}.',
    trClosed: 'سوق الانتقالات مغلق', trClosedWinter: 'تُفتح في الجولة {w}. اللاعبون الأحرار فقط حالياً.', trClosedSummer: 'تُفتح في نهاية الموسم. اللاعبون الأحرار فقط حالياً.',
    acadTitle: 'أكاديمية الشباب • المستوى', acadCapRule: 'السعة: {used}/{cap} • يتطور الشبان بين 16 و19 عاماً؛ وعند 20 تصعيد أو تسريح.',
    acadTierRule: 'المستوى 5: 2x إمكانية +90، 2x إمكانية 85-89، 4x إمكانية 80-84، 7x متوسط • المستوى 4: حتى 85-89.',
    acadTrainRule: 'التدريب الخاص (0.5 M€) مرة أسبوعياً؛ عند 100% +1 تقييم.',
    acadAge20Title: 'تنبيه بلوغ 20 عاماً — تصعيد للفريق الأول؟', acadAge20Sub: 'بلغ الحد الأقصى للعمر (20). صعّده أو يصبح لاعباً حراً.',
    acadUpgradeBtn: 'تطوير', acadScoutBtn: 'بحث عن موهبة (1.5 M€)', acadTrainBtn: 'تدريب خاص (0.5 M€)', acadTrainedDone: 'تم التدريب',
    acadPromoteBtn: 'تصعيد (مجاني)', acadReleaseBtn: 'تسريح', acadAge20Promote: 'تصعيد للفريق الأول', acadAge20Release: 'تسريح حر',
    acadValueWage: 'القيمة {val} • الراتب {wage}/{wk}', acadDevLabel: 'التطور', acadPotLabel: 'الإمكانية',
    boardTrustLabel: 'ثقة الإدارة',
    boardRuleWindow: 'قاعدة الفترة: طلب واحد لكل فئة في كل فترة؛ يُعاد الضبط في الفترة التالية.',
    boardRuleCriteria: 'معايير القبول/الرفض: حسب الميزانية والسمعة والثقة. الرفض يخفض الثقة -3 إلى -4.',
    boardRuleImpact: 'التأثير: النتائج والبطولات والانتقالات تؤثر على الثقة؛ المنشآت +2/+3.',
    boardAcadCard: 'تطوير الأكاديمية', boardAcadDesc: 'يرفع جودة المواهب وسقف الإمكانية. القبول: +2 ثقة.',
    boardTrainCard: 'تطوير منشآت التدريب', boardTrainDesc: 'يزيد سرعة التطور الأسبوعي +6% لكل مستوى. القبول: +2 ثقة.',
    boardStadCard: 'توسعة الملعب', boardStadDesc: 'يضيف +0.35 M€ أسبوعياً لكل مستوى (المستوى 3+ يتطلب 58+ سمعة). القبول: +3 ثقة.',
    boardBudgetCard: 'طلب ميزانية الانتقالات والرواتب', boardBudgetDesc: 'يضخ +6.0 M€ (أو +12.0 M€ عند ارتفاع السمعة والثقة). القبول -2 ثقة.',
    boardUsed: 'مستخدم في الفترة', boardMax: 'الحد الأقصى (5/5)', boardBudgetBtn: 'طلب ميزانية الانتقالات والرواتب',
    boardApprovedLvl: 'تمت الموافقة! المستوى الجديد: {lvl}', boardBudgetAdded: 'تمت الموافقة على الميزانية! +{amt}.',
    boardRejectedRep: 'رفضت الإدارة: يلزم {req} سمعة.', boardRejectedBudget: 'رفضت الإدارة: الميزانية غير كافية.', boardRejectedTrust: 'رفضت الإدارة: ثقة الإدارة منخفضة.',
    staffProgramTitle: 'البرنامج التدريبي الأسبوعي للفريق', staffProgramSub: 'التركيز المختار يؤثر على التطور والجاهزية والإصابات.',
    staffSquadTitle: 'الطاقم الفني', staffMarketTitle: 'سوق المدربين',
    newsPaperBrand: 'الصحيفة الرياضية', newsPreEd: 'عدد ما قبل القمة', newsPostEd: 'عدد ما بعد القمة', newsLegendCol: 'عمود أسطورة النادي',
    newsSecondCol: 'صوت ثانٍ من النادي', newsFanPulse: 'نبض المدرجات', newsCloseBtn: 'إغلاق الصحيفة', newsKickoffBtn: 'الدخول للمباراة',
    dbTitle: 'بنك البيانات', dbLeagues: 'الدوريات', dbEuroCups: 'الكؤوس الأوروبية', dbWorldCup: 'كأس العالم', dbEuroChamp: 'بطولة أوروبا', dbNationalPlayers: 'اللاعبون الدوليون',
    dbCallupsTitle: 'اللاعبون المستدعون للمنتخبات', dbNoCallups: 'لا توجد تقارير دولية بعد.', dbQualStage: 'مجموعات التصفيات', dbQualFixtures: 'مباريات المجموعة',
    dbFinalsHistory: 'النهائيات والأبطال', dbNextCycle: 'الدورة النشطة: {kind} {year} • بالتناوب كل سنتين (دورة 4 سنوات)',
    dbNoFinalsYet: 'لم تُلعب النهائيات بعد (مقررة في صيف {year}).', dbNoPlayersYet: 'لا يوجد لاعبون مسجلون في هذا الدوري.',
    dbGroupWord: 'المجموعة', dbKnockout: 'الأدوار الإقصائية', dbTeamsWord: 'منتخب', dbMatchdayWord: 'الجولة',
    fixHome: 'أرض', fixAway: 'خارج', fixLeagueTag: 'الدوري', fixWeekShort: 'ج',
    careerMuseum: 'خزينة الكؤوس', careerMuseumEmpty: 'لا توجد بطولات محققة بعد.', careerOffers: 'عروض التدريب', careerOffersEmpty: 'تصل العروض في نهاية الموسم.',
    careerStarLevel: 'تقييم المدرب', careerAcceptJob: 'قبول العرض',
    wkUnit: 'أسبوع', kCurrency: 'ألف€',
  },
};

function trText(lang: LangCode, key: keyof UiDict, vars?: Record<string, string | number>): string {
  const base = PARTIAL_UI[lang] || EN_UI;
  let out = base[key] || EN_UI[key];
  if (vars) {
    Object.keys(vars).forEach((k) => {
      out = out.replace(new RegExp(`\\{${k}\\}`, 'g'), String(vars[k]));
    });
  }
  return out;
}

const tPos = (lang: LangCode, pos: Pos) => POS_SHORT_I18N[lang]?.[pos] || POS_SHORT_I18N.en[pos];
const tPosName = (lang: LangCode, pos: Pos) => POS_FULL_I18N[lang]?.[pos] || POS_FULL_I18N.en[pos];
const tStyle = (lang: LangCode, st: Style) => STYLE_LABELS[lang]?.[st] || STYLE_LABELS.en[st];
const tTraining = (lang: LangCode, f: TrainingFocus) => TRAINING_LABELS[lang]?.[f] || TRAINING_LABELS.en[f];
const tTrainingDesc = (lang: LangCode, f: TrainingFocus) =>
  TRAINING_DESC_ALL[lang]?.[f] || TRAINING_DESC_ALL.en[f];
const tFoot = (lang: LangCode, f?: Foot) => FOOT_LABELS[lang]?.[f || 'Sağ'] || FOOT_LABELS.en[f || 'Sağ'];
const tPress = (lang: LangCode, pr: PressLevel) => PRESS_LABELS[lang]?.[pr] || PRESS_LABELS.en[pr];
const tPressDesc = (lang: LangCode, pr: PressLevel): string =>
  lang === 'tr'
    ? pr === 'Düşük'
      ? 'Takım kendi yarı sahasında bekler, kondisyonu korur ve savunma arkasında boşluk bırakmaz.'
      : pr === 'Dengeli'
        ? 'Orta blokta dengeli pres: hem top kazanma hem de enerji kontrolü sağlar.'
        : 'Ön alanda yoğun ve agresif baskı: rakibi hataya zorlayıp pozisyon üretir ama oyuncuları daha hızlı yorar.'
    : pr === 'Düşük'
      ? 'Low block: conserves stamina and keeps space tight behind the back line.'
      : pr === 'Dengeli'
        ? 'Balanced mid-block pressing that mixes ball recovery with steady stamina.'
        : 'Intense high press: forces mistakes and creates chances, but drains stamina faster.';

function tNews(
  lang: LangCode,
  kind:
    | 'appointed' | 'match_w' | 'match_d' | 'match_l' | 'injury' | 'susp' | 'red'
    | 'dev' | 'loan_ret' | 'loan_end' | 'free_sign' | 'staff_hire' | 'future_deal'
    | 'intl_done' | 'intl_friendly' | 'intl_report' | 'champ_win' | 'elim' | 'offer_in',
  vars: Record<string, string | number> = {}
): string {
  const map: Partial<Record<LangCode, Record<string, string>>> = {
    tr: {
      appointed: '{team} ({league}) teknik direktörlüğüne atandın!',
      match_w: '{tag}: {home} {hg}-{ag} {away}{motm}',
      match_d: '{tag}: {home} {hg}-{ag} {away}{motm}',
      match_l: '{tag}: {home} {hg}-{ag} {away}{motm}',
      injury: 'SAKATLIK: {player} ({weeks} hf sahalardan uzak)',
      susp: 'CEZA: {player} (4 sarı kart — 1 maç ceza)',
      red: 'KIRMIZI KART: {player} ({ban} maç ceza)',
      dev: 'GELİŞİM: {player} +1 Güç kazandı (Yeni Güç: {rating})',
      loan_ret: 'KİRA DÖNÜŞÜ: {player} geri döndü ({club})',
      loan_end: 'KİRA BİTTİ: {player} kulübüne döndü',
      free_sign: 'SERBEST TRANSFER: {player} kadroya katıldı',
      staff_hire: 'TEKNİK EKİP: {name} ({stars}) göreve başladı',
      future_deal: 'ANLAŞMA: {player} ({club}) • {amount}',
      intl_done: 'MİLLİ ARA BİTTİ: {label} {md}. maç günü oynandı. Ligler devam ediyor.',
      intl_friendly: 'MİLLİ ARA: Hazırlık maçları tamamlandı. Ligler devam ediyor.',
      intl_report: 'MİLLİ RAPOR ({flag} {nation}): {player} ({label}) — {summary}',
      champ_win: '🏆 ŞAMPİYON: {title} — {team}!{prize}',
      elim: '{title} — elendi.',
      offer_in: 'TEKLİF: {club} → {player} ({amount})',
    },
    en: {
      appointed: 'Appointed manager of {team} ({league})!',
      match_w: '{tag}: {home} {hg}-{ag} {away}{motm}',
      match_d: '{tag}: {home} {hg}-{ag} {away}{motm}',
      match_l: '{tag}: {home} {hg}-{ag} {away}{motm}',
      injury: 'INJURY: {player} out for {weeks} wk',
      susp: 'SUSPENSION: {player} (4 yellows — 1 match ban)',
      red: 'RED CARD: {player} ({ban} match ban)',
      dev: 'GROWTH: {player} +1 OVR (Now {rating})',
      loan_ret: 'LOAN RETURN: {player} returned ({club})',
      loan_end: 'LOAN ENDED: {player} returned to parent club',
      free_sign: 'FREE SIGNING: {player} joined the squad',
      staff_hire: 'STAFF: {name} ({stars}) appointed',
      future_deal: 'AGREEMENT: {player} ({club}) • {amount}',
      intl_done: 'INTERNATIONAL BREAK DONE: {label} MD {md} played. Leagues resume.',
      intl_friendly: 'INTERNATIONAL BREAK: Friendlies completed. Leagues resume.',
      intl_report: 'INTL REPORT ({flag} {nation}): {player} ({label}) — {summary}',
      champ_win: '🏆 CHAMPIONS: {title} — {team}!{prize}',
      elim: '{title} — eliminated.',
      offer_in: 'OFFER: {club} → {player} ({amount})',
    },
    ar_ma: {
      appointed: 'تم تعيينك مدرباً لنادي {team} ({league})!',
      match_w: '{tag}: {home} {hg}-{ag} {away}{motm}',
      match_d: '{tag}: {home} {hg}-{ag} {away}{motm}',
      match_l: '{tag}: {home} {hg}-{ag} {away}{motm}',
      injury: 'إصابة: {player} يغيب {weeks} أسبوع',
      susp: 'إيقاف: {player} (4 بطاقات صفراء — مباراة واحدة)',
      red: 'بطاقة حمراء: {player} (إيقاف {ban} مباريات)',
      dev: 'تطور: {player} +1 تقييم (الآن {rating})',
      loan_ret: 'عودة من الإعارة: {player} عاد ({club})',
      loan_end: 'انتهت الإعارة: {player} عاد لناديه',
      free_sign: 'انتقال حر: {player} انضم للفريق',
      staff_hire: 'الطاقم الفني: تم التعاقد مع {name} ({stars})',
      future_deal: 'اتفاق: {player} ({club}) • {amount}',
      intl_done: 'انتهى التوقف الدولي: لُعبت الجولة {md} من {label}.',
      intl_friendly: 'توقف دولي: انتهت المباريات الودية واستؤنفت الدوريات.',
      intl_report: 'تقرير دولي ({flag} {nation}): {player} ({label}) — {summary}',
      champ_win: '🏆 البطل: {title} — {team}!{prize}',
      elim: '{title} — خروج من البطولة.',
      offer_in: 'عرض: {club} → {player} ({amount})',
    },
  };

  const dict = map[lang] || map.en!;
  let tpl = dict[kind] || map.en![kind] || '{player}';
  Object.keys(vars).forEach((k) => {
    tpl = tpl.replace(new RegExp(`\\{${k}\\}`, 'g'), String(vars[k]));
  });
  return tpl;
}

const SLOT_COUNT = 5;
const SLOT_INDICES = [0, 1, 2, 3, 4];
const POS: Pos[] = ['KL', 'STP', 'SĞB', 'SLB', 'ÖL', 'MO', 'OO', 'SĞK', 'SLK', 'ST'];

const COACH_ROLES: { role: CoachRole }[] = [
  { role: 'assistant' },
  { role: 'fitness' },
  { role: 'youth' },
  { role: 'gk' },
];

const TRAINING_PROGRAMS: { focus: TrainingFocus; title: string; desc: string; devMult: number; formDelta: number; injRisk: number }[] = [
  { focus: 'Dengeli', title: 'Dengeli Program', desc: 'Tüm hatlar için dengeli gelişim ve standart sakatlık riski.', devMult: 1.0, formDelta: 0.05, injRisk: 1.0 },
  { focus: 'Hücum', title: 'Hücum & Bitiricilik', desc: 'Forvet, kanat ve 10 numaraların gelişimi ve gol formunu artırır.', devMult: 1.16, formDelta: 0.12, injRisk: 1.1 },
  { focus: 'Savunma', title: 'Savunma & Pozisyon', desc: 'Stoper, bek ve ön liberoların gelişim ve savunma direncini artırır.', devMult: 1.16, formDelta: 0.1, injRisk: 1.08 },
  { focus: 'Taktik', title: 'Taktik & Duran Top', desc: 'Tüm kadronun maç içi oyun planı ve duran top verimini güçlendirir.', devMult: 1.08, formDelta: 0.16, injRisk: 0.95 },
  { focus: 'Kondisyon', title: 'Kondisyon & Toparlanma', desc: 'Sakatlık riskini düşürür, sakat oyuncuların iyileşmesini hızlandırır.', devMult: 0.88, formDelta: 0.08, injRisk: 0.65 },
];

const SET_PIECE_META: { key: SetPieceRole; maxSlots: number }[] = [
  { key: 'captain', maxSlots: 3 },
  { key: 'penalty', maxSlots: 5 },
  { key: 'rightCorner', maxSlots: 3 },
  { key: 'leftCorner', maxSlots: 3 },
  { key: 'shortFreeKick', maxSlots: 3 },
  { key: 'longFreeKick', maxSlots: 3 },
];

const LEGACY_KEY = 'futbol-menajer-v6';
const SLOT_KEYS = [
  'futbol-menajer-v6-slot-0',
  'futbol-menajer-v6-slot-1',
  'futbol-menajer-v6-slot-2',
  'futbol-menajer-v6-slot-3',
  'futbol-menajer-v6-slot-4',
];

const CUP_META: Record<CupType, { name: string; short: string; color: string; win: number; draw: number; pass: number; trophy: number; minR: number; maxR: number }> = {
  UCL:  { name: 'Kıta Şampiyonlar Kupası', short: 'ŞK', color: '#38BDF8', win: 1.6, draw: 0.8, pass: 4.0, trophy: 10.0, minR: 78, maxR: 92 },
  UEL:  { name: 'Kıta Avrupa Kupası',      short: 'AK', color: '#F59E0B', win: 1.2, draw: 0.6, pass: 3.0, trophy: 7.0,  minR: 71, maxR: 81 },
  UECL: { name: 'Kıta Gelişim Kupası',     short: 'GK', color: '#22C55E', win: 0.8, draw: 0.4, pass: 2.0, trophy: 5.0,  minR: 62, maxR: 73 },
};

const EURO_COEFF_MATCH: Record<CupType, { win: number; draw: number; loss: number }> = {
  UCL:  { win: 4.0, draw: 2.0, loss: 0.75 },
  UEL:  { win: 3.0, draw: 1.5, loss: 0.50 },
  UECL: { win: 2.0, draw: 1.0, loss: 0.25 },
};
const EURO_COEFF_PASS = 2.0;
const EURO_COEFF_CHAMPION = 4.0;

// ---------- 108 TAKIMLIK SABİT İLK SEZON AVRUPA HAVUZU & ÜLKE KONTENJANLARI ----------
const SEASON_1_COUNTRY_QUOTAS: Record<string, QuotaEntry> = {
  'İngiltere': { ucl: 5, uel: 3, uecl: 1 },
  'İspanya': { ucl: 5, uel: 2, uecl: 1 },
  'Almanya': { ucl: 4, uel: 2, uecl: 2 },
  'İtalya': { ucl: 4, uel: 2, uecl: 2 },
  'Fransa': { ucl: 3, uel: 2, uecl: 2 },
  'Türkiye': { ucl: 2, uel: 2, uecl: 3 },
  'Hollanda': { ucl: 2, uel: 2, uecl: 2 },
  'Belçika': { ucl: 1, uel: 2, uecl: 2 },
  'Avusturya': { ucl: 1, uel: 2, uecl: 2 },
  'Portekiz': { ucl: 2, uel: 1, uecl: 1 },
  'Norveç': { ucl: 2, uel: 1, uecl: 1 },
  'Çekya': { ucl: 1, uel: 2, uecl: 1 },
  'Yunanistan': { ucl: 1, uel: 2, uecl: 1 },
  'Rusya': { ucl: 1, uel: 0, uecl: 3 },
  'Danimarka': { ucl: 1, uel: 1, uecl: 2 },
  'İskoçya': { ucl: 0, uel: 1, uecl: 2 },
  'İsveç': { ucl: 0, uel: 1, uecl: 2 },
  'Ukrayna': { ucl: 1, uel: 1, uecl: 1 },
  'Polonya': { ucl: 0, uel: 2, uecl: 0 },
  'Hırvatistan': { ucl: 0, uel: 1, uecl: 1 },
  'Sırbistan': { ucl: 0, uel: 1, uecl: 1 },
  'Romanya': { ucl: 0, uel: 1, uecl: 1 },
  'İsviçre': { ucl: 0, uel: 0, uecl: 2 },
};

const SEASON_1_POOL_BY_CUP: Record<CupType, { name: string; country: string; rating: number }[]> = {
  UCL: [
    { name: 'North London Gunners', country: 'İngiltere', rating: 87 },
    { name: 'Birmingham Lions', country: 'İngiltere', rating: 81 },
    { name: 'Merseyside Reds', country: 'İngiltere', rating: 86 },
    { name: 'Blue Manchester', country: 'İngiltere', rating: 87 },
    { name: 'Red Devils FC', country: 'İngiltere', rating: 83 },
    { name: 'Royal Madrid CF', country: 'İspanya', rating: 90 },
    { name: 'Barça F.C.', country: 'İspanya', rating: 89 },
    { name: 'Atleti Colchoneros Madrid', country: 'İspanya', rating: 84 },
    { name: 'Los Beticos', country: 'İspanya', rating: 76 },
    { name: 'F.C. Villa Submari', country: 'İspanya', rating: 77 },
    { name: 'F.C. Bavyera Münih', country: 'Almanya', rating: 89 },
    { name: 'BVB Yellow Wall', country: 'Almanya', rating: 82 },
    { name: 'RB Roten Bullen', country: 'Almanya', rating: 81 },
    { name: 'VfB Schwaben 1893', country: 'Almanya', rating: 77 },
    { name: 'Lombardia Milano', country: 'İtalya', rating: 86 },
    { name: 'SSC Blue Napoli', country: 'İtalya', rating: 84 },
    { name: '1927 Roma F.C.', country: 'İtalya', rating: 78 },
    { name: 'Lario Como F.C.', country: 'İtalya', rating: 72 },
    { name: 'Paris Rouge Bleu', country: 'Fransa', rating: 88 },
    { name: 'Lille Nord Dogues', country: 'Fransa', rating: 76 },
    { name: 'Lens Sang et Or', country: 'Fransa', rating: 74 },
    { name: 'Eindhoven Boeren', country: 'Hollanda', rating: 80 },
    { name: 'Rotterdam Noord Kameraden', country: 'Hollanda', rating: 77 },
    { name: 'Brugge Blauw 1891', country: 'Belçika', rating: 77 },
    { name: 'Porto Dragões F.C.', country: 'Portekiz', rating: 79 },
    { name: 'Lisboa Leões 1906', country: 'Portekiz', rating: 80 },
    { name: 'Copenhagen Lions FC', country: 'Danimarka', rating: 76 },
    { name: 'Bodø Yellow Storm', country: 'Norveç', rating: 75 },
    { name: 'Stavanger Vikings FC', country: 'Norveç', rating: 69 },
    { name: 'Slavia Sešívaní', country: 'Çekya', rating: 74 },
    { name: 'AEK Enosi FC', country: 'Yunanistan', rating: 73 },
    { name: 'St. Petersburg Zenitians', country: 'Rusya', rating: 77 },
    { name: 'Donetsk Miners FC', country: 'Ukrayna', rating: 75 },
    { name: 'Linz Athletes FC', country: 'Avusturya', rating: 70 },
    { name: 'Fener 1907 F.C.', country: 'Türkiye', rating: 79 },
    { name: 'Galata 1905 F.C.', country: 'Türkiye', rating: 80 },
  ],
  UEL: [
    { name: 'South London Eagles', country: 'İngiltere', rating: 79 },
    { name: 'AFC Black Cats', country: 'İngiltere', rating: 78 },
    { name: 'AFC Cherry Grove', country: 'İngiltere', rating: 78 },
    { name: 'Vigo Celestes F.C.', country: 'İspanya', rating: 71 },
    { name: 'La Real Txuri-Urdin', country: 'İspanya', rating: 77 },
    { name: 'TSG Hoffe 1899', country: 'Almanya', rating: 71 },
    { name: 'Bayer Werkself 04', country: 'Almanya', rating: 84 },
    { name: 'Piemonte Calcio', country: 'İtalya', rating: 82 },
    { name: 'Milano F.C.', country: 'İtalya', rating: 82 },
    { name: 'Beşiktaş 1903 F.C.', country: 'Türkiye', rating: 77 },
    { name: 'Trabzon 1967', country: 'Türkiye', rating: 73 },
    { name: 'Nijmegen Keizer F.C.', country: 'Hollanda', rating: 65 },
    { name: 'Alkmaar Kaas F.C.', country: 'Hollanda', rating: 72 },
    { name: 'Marseille Phoceens FC', country: 'Fransa', rating: 79 },
    { name: 'Lyon Gones F.C.', country: 'Fransa', rating: 76 },
    { name: 'Anderlecht Paars-Wit', country: 'Belçika', rating: 74 },
    { name: 'Saint-Gilloise Union', country: 'Belçika', rating: 76 },
    { name: 'Lisboa Águias 1904', country: 'Portekiz', rating: 79 },
    { name: 'Celtic Bhoys FC', country: 'İskoçya', rating: 77 },
    { name: 'Djurgården Iron Stoves', country: 'İsveç', rating: 70 },
    { name: 'Zagreb Modri FC', country: 'Hırvatistan', rating: 75 },
    { name: 'Red Star Delije FC', country: 'Sırbistan', rating: 74 },
    { name: 'Kyiv Dynamo FC', country: 'Ukrayna', rating: 74 },
    { name: 'FCSB Roș-Albaștri FC', country: 'Romanya', rating: 71 },
    { name: 'Poznań Railwaymen SC', country: 'Polonya', rating: 72 },
    { name: 'Białystok Jaga FC', country: 'Polonya', rating: 71 },
    { name: 'Midtjylland Wolves FC', country: 'Danimarka', rating: 74 },
    { name: 'Lillestrøm Canaries FC', country: 'Norveç', rating: 67 },
    { name: 'Sparta Rudí', country: 'Çekya', rating: 74 },
    { name: 'Viktoria Plzeňáci', country: 'Çekya', rating: 72 },
    { name: 'Olympiacos Thrylos FC', country: 'Yunanistan', rating: 75 },
    { name: 'PAOK Dikefalos FC', country: 'Yunanistan', rating: 74 },
    { name: 'Salzburg Alps FC', country: 'Avusturya', rating: 76 },
    { name: 'Graz Blackies SC', country: 'Avusturya', rating: 73 },
    { name: 'North London Spurs', country: 'İngiltere', rating: 82 },
    { name: 'West London Blues', country: 'İngiltere', rating: 85 },
  ],
  UECL: [
    { name: 'Aarhus White Lions', country: 'Danimarka', rating: 69 },
    { name: 'Nordsjælland Tigers', country: 'Danimarka', rating: 71 },
    { name: 'Thunersee United', country: 'İsviçre', rating: 66 },
    { name: 'Lugano Ceresio SC', country: 'İsviçre', rating: 70 },
    { name: 'Twente Tukker F.C.', country: 'Hollanda', rating: 70 },
    { name: 'Amsterdam Goden', country: 'Hollanda', rating: 76 },
    { name: 'Sint-Truiden Kanaries', country: 'Belçika', rating: 63 },
    { name: 'Gent Buffalo F.C.', country: 'Belçika', rating: 72 },
    { name: 'Bergen Red Lions', country: 'Norveç', rating: 71 },
    { name: 'Göztepe 1925 F.C.', country: 'Türkiye', rating: 71 },
    { name: 'Başakşehir F.C.', country: 'Türkiye', rating: 72 },
    { name: 'Bergamo Calcio F.C.', country: 'İtalya', rating: 82 },
    { name: 'Mjällby Islanders FC', country: 'İsveç', rating: 65 },
    { name: 'Los Azulones', country: 'İspanya', rating: 69 },
    { name: 'South Coast Seagulls', country: 'İngiltere', rating: 80 },
    { name: 'Split Bili FC', country: 'Hırvatistan', rating: 73 },
    { name: 'Monaco Rouge et Blanc', country: 'Fransa', rating: 77 },
    { name: 'Jablonec Stromovci', country: 'Çekya', rating: 63 },
    { name: 'SCF Black Forest Eagles', country: 'Almanya', rating: 72 },
    { name: 'Panathinaikos Trifilli FC', country: 'Yunanistan', rating: 73 },
    { name: 'Universitatea Știința FC', country: 'Romanya', rating: 69 },
    { name: 'Vojvodina Lale FC', country: 'Sırbistan', rating: 67 },
    { name: 'Braga 1921', country: 'Portekiz', rating: 75 },
    { name: 'Moskva Dynamo Icons', country: 'Rusya', rating: 73 },
    { name: 'Moskva Myaso SC', country: 'Rusya', rating: 74 },
    { name: 'Krasnodar Bulls FC', country: 'Rusya', rating: 75 },
    { name: 'Hearts Jambos FC', country: 'İskoçya', rating: 72 },
    { name: 'Rangers Gers FC', country: 'İskoçya', rating: 76 },
    { name: 'Dadaşlar 1968 F.C.', country: 'Türkiye', rating: 68 },
    { name: 'Vienna Rapidia SC', country: 'Avusturya', rating: 71 },
    { name: 'Vienna Austriana FC', country: 'Avusturya', rating: 69 },
    { name: 'Hammarby Bajen FC', country: 'İsveç', rating: 69 },
    { name: 'Kharkiv Metalist 1925', country: 'Ukrayna', rating: 65 },
    { name: 'Frankfurt Eagles', country: 'Almanya', rating: 77 },
    { name: 'Latium F.C.', country: 'İtalya', rating: 77 },
    { name: 'Nice aiglons F.C.', country: 'Fransa', rating: 74 },
  ],
};

const ALL_108_FIXED_TEAMS = [
  ...SEASON_1_POOL_BY_CUP.UCL,
  ...SEASON_1_POOL_BY_CUP.UEL,
  ...SEASON_1_POOL_BY_CUP.UECL,
];

const DOM_COLOR = '#A855F7';
const EURO_KO_WEEKS: Record<'Play-Off' | 'Son 16' | 'Çeyrek Final' | 'Yarı Final' | 'Final', number[]> = {
  'Play-Off': [15, 17], 'Son 16': [19, 21], 'Çeyrek Final': [23, 25], 'Yarı Final': [27, 29], 'Final': [31],
};
const DOM_WEEKS: Record<DomStage, number[]> = {
  'Son 16': [4, 7], 'Çeyrek Final': [11, 14], 'Yarı Final': [19, 22], 'Final': [28],
};
const DOM_PRIZE: Record<DomStage, number> = {
  'Son 16': 1.5, 'Çeyrek Final': 2.5, 'Yarı Final': 4.0, 'Final': 8.5,
};

// ---------- DİZİLİŞ VE TAKTİK ----------
type FormationDef = { rows: Pos[][]; atk: number; conc: number; desc: string };

const FORMATIONS: Record<string, FormationDef> = {
  '4-2-3-1': { rows: [['ST'], ['SLK', 'OO', 'SĞK'], ['ÖL', 'MO'], ['SLB', 'STP', 'STP', 'SĞB'], ['KL']], atk: 1.04, conc: 1.02, desc: 'Modern denge: çift pivot, 10 numara ve kanatlar' },
  '4-4-2': { rows: [['ST', 'ST'], ['SLK', 'MO', 'MO', 'SĞK'], ['SLB', 'STP', 'STP', 'SĞB'], ['KL']], atk: 1.00, conc: 1.00, desc: 'Dengeli klasik çift santrafor sistemi' },
  '4-3-3': { rows: [['SLK', 'ST', 'SĞK'], ['MO', 'ÖL', 'MO'], ['SLB', 'STP', 'STP', 'SĞB'], ['KL']], atk: 1.08, conc: 1.06, desc: 'Hücum ağırlıklı kanat ve üçlü orta saha' },
  '4-1-4-1': { rows: [['ST'], ['SLK', 'MO', 'MO', 'SĞK'], ['ÖL'], ['SLB', 'STP', 'STP', 'SĞB'], ['KL']], atk: 0.96, conc: 0.95, desc: 'Tek ön libero ile kompakt orta saha kontrolü' },
  '4-3-1-2': { rows: [['ST', 'ST'], ['OO'], ['MO', 'ÖL', 'MO'], ['SLB', 'STP', 'STP', 'SĞB'], ['KL']], atk: 1.06, conc: 1.05, desc: 'Ofansif orta saha destekli çift santrafor' },
  '4-1-2-1-2': { rows: [['ST', 'ST'], ['OO'], ['MO', 'MO'], ['ÖL'], ['SLB', 'STP', 'STP', 'SĞB'], ['KL']], atk: 1.07, conc: 1.06, desc: 'Baklava orta saha, hızlı dikey pas oyunu' },
  '4-3-2-1': { rows: [['ST'], ['OO', 'OO'], ['MO', 'ÖL', 'MO'], ['SLB', 'STP', 'STP', 'SĞB'], ['KL']], atk: 1.01, conc: 1.00, desc: 'Çam ağacı dizilişi, çift 10 numara ile merkez hakimiyeti' },
  '4-5-1': { rows: [['ST'], ['SLK', 'MO', 'ÖL', 'MO', 'SĞK'], ['SLB', 'STP', 'STP', 'SĞB'], ['KL']], atk: 0.92, conc: 0.93, desc: 'Kalabalık orta saha ve kontra atak' },
  '3-5-2': { rows: [['ST', 'ST'], ['SLK', 'MO', 'ÖL', 'MO', 'SĞK'], ['STP', 'STP', 'STP'], ['KL']], atk: 1.03, conc: 1.03, desc: 'Üçlü stoper, yoğun orta saha ve çift santrafor' },
  '3-4-2-1': { rows: [['ST'], ['OO', 'OO'], ['SLK', 'ÖL', 'MO', 'SĞK'], ['STP', 'STP', 'STP'], ['KL']], atk: 1.09, conc: 1.08, desc: 'Üçlü stoper, çift 10 numara destekli hücum' },
  '3-4-3': { rows: [['SLK', 'ST', 'SĞK'], ['SLB', 'MO', 'MO', 'SĞB'], ['STP', 'STP', 'STP'], ['KL']], atk: 1.12, conc: 1.12, desc: 'Çok riskli yüksek pres ve üçlü hücum hattı' },
  '5-3-2': { rows: [['ST', 'ST'], ['MO', 'ÖL', 'MO'], ['SLB', 'STP', 'STP', 'STP', 'SĞB'], ['KL']], atk: 0.92, conc: 0.90, desc: 'Beşli savunma ve çift forvetli kontra' },
  '5-2-3': { rows: [['SLK', 'ST', 'SĞK'], ['ÖL', 'MO'], ['SLB', 'STP', 'STP', 'STP', 'SĞB'], ['KL']], atk: 0.98, conc: 0.97, desc: 'Beşli savunma, hızlı üçlü hücum hattı' },
  '5-4-1': { rows: [['ST'], ['SLK', 'ÖL', 'MO', 'SĞK'], ['SLB', 'STP', 'STP', 'STP', 'SĞB'], ['KL']], atk: 0.87, conc: 0.86, desc: 'Katı savunma duvarı, skoru koruma' },
};
const FORMATION_NAMES = Object.keys(FORMATIONS);

type StyleDef = { atk: number; conc: number; drain: number; aerialBonus: number; wingerBonus: number; desc: string };

const STYLES: Record<Style, StyleDef> = {
  'Hücum': { atk: 1.1, conc: 1.1, drain: 0.68, aerialBonus: 0, wingerBonus: 1.05, desc: 'Daha çok gol atarsın, daha çok yersin' },
  'Dengeli': { atk: 1.0, conc: 1.0, drain: 0.56, aerialBonus: 0, wingerBonus: 1.0, desc: 'Standart oyun' },
  'Savunma': { atk: 0.9, conc: 0.9, drain: 0.46, aerialBonus: 0.03, wingerBonus: 0.92, desc: 'Az gol atarsın, az yersin' },
  'Gegenpres': { atk: 1.14, conc: 1.13, drain: 0.74, aerialBonus: 0.02, wingerBonus: 1.08, desc: 'Sürekli ön alan baskısı: yüksek gol ve tempo, hızlı yorgunluk' },
  'Tiki Taka': { atk: 1.05, conc: 0.94, drain: 0.52, aerialBonus: -0.02, wingerBonus: 1.04, desc: 'Kısa pas ve top kontrolü: rakipte top tutarak savunmayı korur' },
  'Uzun Top': { atk: 1.06, conc: 1.04, drain: 0.55, aerialBonus: 0.14, wingerBonus: 0.95, desc: 'Direkt dikey uzun paslar ve hava topları; uzun/fizikli forvetlere uygun' },
  'Kanat Oyunu': { atk: 1.08, conc: 1.05, drain: 0.6, aerialBonus: 0.07, wingerBonus: 1.22, desc: 'Kenar bindirmeleri ve ortalar; kanat ve bek oyuncularını öne çıkarır' },
  'Kontra Atak': { atk: 0.96, conc: 0.92, drain: 0.44, aerialBonus: 0.02, wingerBonus: 1.14, desc: 'Kompakt savunma ve ani çıkışlar; düşük enerji tüketimi' },
  'Komple Hücum': { atk: 1.2, conc: 1.22, drain: 0.8, aerialBonus: 0.04, wingerBonus: 1.12, desc: 'Tüm hatlarla ileri çıkış: çok yüksek gol şansı ama savunma açık verir' },
  'Komple Savunma': { atk: 0.82, conc: 0.82, drain: 0.4, aerialBonus: 0.05, wingerBonus: 0.86, desc: 'Derin savunma bloğu: gol yemeyi en aza indirir, gol üretimi düşüktür' },
};
const STYLE_NAMES = Object.keys(STYLES) as Style[];

const PRESS_MOD: Record<PressLevel, { atk: number; conc: number; drain: number }> = {
  'Düşük': { atk: 0.93, conc: 0.94, drain: 0.85 },
  'Dengeli': { atk: 1.0, conc: 1.0, drain: 1.0 },
  'Yüksek': { atk: 1.09, conc: 1.09, drain: 1.18 },
};

const slotsFor = (f: string): Record<Pos, number> => {
  const out: Record<Pos, number> = { KL: 0, STP: 0, SĞB: 0, SLB: 0, ÖL: 0, MO: 0, OO: 0, SĞK: 0, SLK: 0, ST: 0 };
  const def = FORMATIONS[f] || FORMATIONS['4-2-3-1'];
  def.rows.forEach((row) => row.forEach((p) => { out[p] += 1; }));
  return out;
};

// ---------- YARDIMCILAR ----------
const FIRST = ['Ali','Mehmet','Luca','Marco','Hugo','Pierre','Jack','Tom','Diego','Pablo','Lars','Jan','Rui','Bruno','Emre','Kerem','Omar','Yusuf','Noah','Leo','Mateo','Felix','Sami','Ivan','Nico','Adam','Arda','Semih','Kenan','Ege'];
const LAST = ['Yılmaz','Demir','Rossi','Bianchi','Dubois','Martin','Smith','Walker','García','López','De Vries','Bakker','Müller','Schmidt','Silva','Costa','Kaya','Çelik','Hassan','Novak','Petrov','Moreau','Fischer','Santos','Ferrari','Jansen','Kılıç','Aydın','Yıldız','Şahin'];
const rnd = (a: number, b: number) => Math.floor(Math.random() * (b - a + 1)) + a;
const pick = <T,>(arr: T[]): T => arr[rnd(0, arr.length - 1)];
const shuffle = <T,>(arr: T[]): T[] => [...arr].sort(() => Math.random() - 0.5);
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const fmt = (n: number) => `${n.toFixed(1)} M€`;
const fmtWage = (w: number, lang: LangCode = 'tr') =>
  w < 1 ? `${Math.round(w * 1000)} ${trText(lang, 'kCurrency')}` : `${w.toFixed(2)} M€`;
const fmtPts = (n: number) => Number(n.toFixed(2)).toString();
const uid = () => Math.random().toString(36).slice(2, 9);
const normTr = (str: string) => str.toLocaleLowerCase('tr').trim();
const starStr = (n: number) => '★'.repeat(clamp(Math.round(n), 1, 5)) + '☆'.repeat(Math.max(0, 5 - clamp(Math.round(n), 1, 5)));

const pad2 = (n: number) => (n < 10 ? `0${n}` : `${n}`);
const fmtDate = (ts?: number) => {
  if (!ts) return '';
  const d = new Date(ts);
  return `${pad2(d.getDate())}.${pad2(d.getMonth() + 1)} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
};

function computeManagerStars(profile: ManagerProfile): number {
  if (typeof profile.stars === 'number') return clamp(profile.stars, 0.5, 5);
  const repBase = clamp((profile.rep - 30) / 13.5, 1, 4.4);
  const trophyBonus = Math.min(1.2, profile.trophies.length * 0.35);
  const winRate = profile.played >= 10 ? profile.w / profile.played : 0.45;
  const winBonus = clamp((winRate - 0.45) * 1.2, -0.3, 0.5);
  const raw = clamp(repBase + trophyBonus + winBonus, 1, 5);
  return Math.round(raw * 2) / 2;
}


// ---------- TAKIM YILDIZ SİSTEMİ (OVR yerine) ----------
function teamStarRating(ovr: number): number {
  if (ovr >= 85) return 5;
  if (ovr >= 80) return 4.5;
  if (ovr >= 75) return 4;
  if (ovr >= 70) return 3.5;
  if (ovr >= 65) return 3;
  if (ovr >= 60) return 2.5;
  if (ovr >= 55) return 2;
  if (ovr >= 50) return 1.5;
  return 1;
}
function teamFanStars(name: string, rating: number): number {
  const base = rating >= 85 ? 5 : rating >= 80 ? 4.5 : rating >= 76 ? 4 : rating >= 72 ? 3.5 : rating >= 68 ? 3 : rating >= 64 ? 2.5 : rating >= 60 ? 2 : 1.5;
  const q = seedRand(`fans-${name}`)();
  const bonus = q < 0.2 ? 0.5 : q < 0.27 ? 1 : 0;
  return clamp(base + bonus, 1, 5);
}

function StarRating({ value, size = 14, color = '#F59E0B' }: { value: number; size?: number; color?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      {[0, 1, 2, 3, 4].map((i) => {
        const fill = clamp(value - i, 0, 1);
        return (
          <View key={i} style={{ width: size + 2, height: size + 3 }}>
            <Text style={{ fontSize: size, lineHeight: size + 3, color: C.line }}>★</Text>
            {fill > 0 && (
              <View style={{ position: 'absolute', left: 0, top: 0, width: (size + 2) * fill - (fill < 1 ? 1 : 0), height: size + 3, overflow: 'hidden' }}>
                <Text numberOfLines={1} style={{ fontSize: size, lineHeight: size + 3, color, width: size + 4 }}>★</Text>
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
}

function teamStarText(ovr: number): string {
  const n = teamStarRating(ovr);
  const full = Math.floor(n);
  return '★'.repeat(full) + (n % 1 ? '½' : '') + ` ${n.toFixed(1)}`;
}

function buildAppointmentNewspaper(ctx: {
  lang: LangCode; club: string; country: string; leagueName: string; managerName: string;
  teamStars: number; mgrStars: number; season: number;
}): NewspaperIssue {
  const isTr = ctx.lang === 'tr';
  const clubU = ctx.club.toUpperCase();
  const name = ctx.managerName || (isTr ? 'Yeni menajer' : 'The new manager');
  const [legend1, legend2] = pickClubLegends(ctx.club, ctx.country, ctx.season * 7 + ctx.club.length);
  const gap = ctx.teamStars - ctx.mgrStars;
  const powerTr = ctx.teamStars >= 5 ? 'süper güç' : ctx.teamStars >= 4.5 ? 'dev' : ctx.teamStars >= 4 ? 'büyük hedefli' : 'iddialı';
  const powerEn = ctx.teamStars >= 5 ? 'European superpower' : ctx.teamStars >= 4.5 ? 'heavyweight' : ctx.teamStars >= 4 ? 'big-ambition' : 'ambitious';
  const risky = gap > 0;
  const sev = gap >= 2;
  const editionMeta = isTr ? `SEZON ${ctx.season} • ATAMA ÖZEL` : `SEASON ${ctx.season} • APPOINTMENT SPECIAL`;
  const legendRole = isTr ? `${ctx.club} Efsanesi` : `${ctx.club} Legend`;

  if (risky) {
    return {
      id: `appoint-${Date.now()}`, phase: 'pre', reason: 'title_race', tone: 'crisis',
      reasonLabel: isTr ? 'TARTIŞMALI ATAMA' : 'CONTROVERSIAL APPOINTMENT',
      editionMeta: editionMeta,
      editionTag: isTr ? 'SICAK GELİŞME' : 'BREAKING NEWS',
      ctaLabel: isTr ? 'Gazeteyi Kapat & Göreve Başla' : 'Close Paper & Start Work',
      matchLine: `${ctx.leagueName} • ${ctx.club}`,
      headline: isTr
        ? (sev ? `${clubU} BÜYÜK KUMAR OYNADI: TECRÜBESİZ MENAJERLE ANLAŞTI!` : `${clubU} TECRÜBESİZ MENAJERLE ANLAŞTI!`)
        : (sev ? `${clubU} GAMBLE ON AN INEXPERIENCED MANAGER!` : `${clubU} AGREE DEAL WITH INEXPERIENCED MANAGER!`),
      subhead: isTr
        ? `Daha önce büyük bir başarısı olmayan ${name}, ${powerTr} ${ctx.club} kulübünün başına geçti. Camiada soru işaretleri büyüyor; yönetim kurulu, ilk sezonda hedeflerin tutturulacağına dair sözünü verdi.`
        : `${name}, with little top-level experience, takes charge of ${powerEn} ${ctx.club}. Doubts are growing around the club; the board insists the targets are achievable.`,
      legendName: legend1, legendRole,
      legendQuote: isTr
        ? `"Bu armanın ağırlığını taşımak kolay değil. Daha önce hiçbir şey kazanmamış birine bu kadar büyük bir kulübü emanet etmek bana cesaret değil, risk gibi geliyor. Yine de sahada kanıtlasın, bekleyip göreceğiz."`
        : `"Carrying the weight of this badge is not easy. Handing a club this big to someone unproven feels like a risk, not courage. Let him prove it on the pitch."`,
      secondLegendName: legend2,
      secondLegendQuote: isTr
        ? `"Biz döneminde şampiyonluk için yaşardık. Şimdi deneyimsiz bir isimle yola çıkmak çok cesur bir karar. İlk üç haftada sonuç gelmezse tribünler sabretmez."`
        : `"In our day we lived for titles. Starting out with an inexperienced name is brave. If results do not come in the first weeks, the stands will not be patient."`,
      fanQuote: isTr
        ? `Sosyal medyada #YönetimIstifa etiketi gündem oldu. "Bu kulüp denemelere kurban gidemez!" diyen taraftarlar tepkili; bir kısmı ise "Bir şans verelim, sahada konuşsun" diyor.`
        : `The hashtag #BoardOut is trending. "This club is not a place for experiments!" say angry supporters, while others ask: "Give him a chance, let the results talk."`,
      trustSnapshot: 50,
    };
  }
  return {
    id: `appoint-${Date.now()}`, phase: 'pre', reason: 'title_race', tone: 'preview',
    reasonLabel: isTr ? 'YENİ TEKNİK DİREKTÖR' : 'NEW MANAGER',
    editionMeta: editionMeta,
    editionTag: isTr ? 'ATAMA HABERİ' : 'APPOINTMENT NEWS',
    ctaLabel: isTr ? 'Gazeteyi Kapat & Göreve Başla' : 'Close Paper & Start Work',
    matchLine: `${ctx.leagueName} • ${ctx.club}`,
    headline: isTr ? `${clubU} YENİ TEKNİK DİREKTÖRÜNÜ TANITTI!` : `${clubU} UNVEIL THEIR NEW MANAGER!`,
    subhead: isTr
      ? `${name}, ${ctx.club} kulübünde göreve başladı. Yönetim, kulübün seviyesine uygun bir atama yaptığını belirtti ve ilk sezon için net hedefler paylaştı.`
      : `${name} has taken charge of ${ctx.club}. The board says it is a fitting appointment and has set clear targets for the first season.`,
    legendName: legend1, legendRole,
    legendQuote: isTr
      ? `"Doğru zamanda doğru isim. Soyunma odasına huzur getirecek bir hoca bekliyorduk. Ona destek olmak hepimizin görevi."`
      : `"The right name at the right time. We needed a coach who brings calm to the dressing room. It is up to all of us to back him."`,
    secondLegendName: legend2,
    secondLegendQuote: isTr
      ? `"Bu formayı sırtında taşıyan herkes sabırlı olmalı. Hocaya zaman tanınırsa sonuçlar gelir."`
      : `"Everyone who wears this shirt must be patient. Give the manager time and the results will come."`,
    fanQuote: isTr
      ? `Taraftar gruplarından olumlu mesajlar geldi: "Hoş geldin hocam, bu sezon tribünler arkanda!"`
      : `Supporter groups sent positive messages: "Welcome, boss. The stands are behind you this season!"`,
    trustSnapshot: 60,
  };
}

function computeSeasonGrade(finalRank: number, targetRank: number, wonCup: boolean, wonEuro: boolean): SeasonGrade {
  const diff = targetRank - finalRank;
  let lvl = diff >= 3 || finalRank === 1 ? 4 : diff >= 1 ? 3 : diff >= -1 ? 2 : diff >= -4 ? 1 : 0;
  if (wonEuro) lvl = 4;
  else if (wonCup) lvl = Math.min(4, lvl + 1);
  return (['F', 'D', 'C', 'B', 'A'] as SeasonGrade[])[lvl];
}
// [+1 yıldız olasılığı, +0.5 yıldız olasılığı]
const CAMP_ODDS: Record<SeasonGrade, [number, number]> = {
  A: [1, 0], B: [0.75, 0.25], C: [0, 0.5], D: [0, 0.25], F: [0, 0],
};

function tManagerTitle(lang: LangCode, rep: number): string {
  if (lang === 'tr') return rep >= 85 ? 'Efsane Menajer' : rep >= 72 ? 'Elit Taktisyen' : rep >= 58 ? 'Aranan Menajer' : rep >= 45 ? 'Deneyimli Hoca' : 'Genç Teknik Direktör';
  if (lang === 'es') return rep >= 85 ? 'Entrenador Leyenda' : rep >= 72 ? 'Táctico de Élite' : rep >= 58 ? 'Técnico Cotizado' : rep >= 45 ? 'Entrenador Experto' : 'Técnico Promesa';
  if (lang === 'pt') return rep >= 85 ? 'Treinador Lendário' : rep >= 72 ? 'Tático de Elite' : rep >= 58 ? 'Treinador Requisitado' : rep >= 45 ? 'Treinador Experiente' : 'Jovem Treinador';
  if (lang === 'de') return rep >= 85 ? 'Legendärer Trainer' : rep >= 72 ? 'Elite-Taktiker' : rep >= 58 ? 'Gefragter Trainer' : rep >= 45 ? 'Erfahrener Coach' : 'Junger Trainer';
  if (lang === 'ar_ma') return rep >= 85 ? 'مدرب أسطوري' : rep >= 72 ? 'تكتيكي نخبة' : rep >= 58 ? 'مدرب مطلوب' : rep >= 45 ? 'مدرب خبير' : 'مدرب صاعد';
  return rep >= 85 ? 'Legendary Manager' : rep >= 72 ? 'Elite Tactician' : rep >= 58 ? 'Sought-After Manager' : rep >= 45 ? 'Experienced Coach' : 'Rising Manager';
}

const trophyColor = (kind: Trophy['kind']) => {
  if (kind === 'ucl') return CUP_META.UCL.color;
  if (kind === 'uel') return CUP_META.UEL.color;
  if (kind === 'uecl') return CUP_META.UECL.color;
  if (kind === 'cup') return DOM_COLOR;
  return '#FACC15';
};

const valueOf = (rating: number, age: number) => {
  const base = Math.pow(Math.max(0, rating - 50), 2) / 12;
  const mult = age < 24 ? 1.3 : age > 31 ? 0.6 : 1;
  return Math.max(0.5, Math.round(base * mult * 10) / 10);
};

const wageOf = (rating: number) =>
  Math.max(0.02, Math.round((Math.pow(Math.max(0, rating - 45), 2) / 7200 + 0.015) * 100) / 100);

const effectiveWage = (p: Player) => {
  const base = p.wage ?? wageOf(p.rating);
  if (p.loanStatus === 'loaned_out') {
    const share = clamp(p.loanWageShare ?? 0.65, 0, 1);
    return +(base * (1 - share)).toFixed(3);
  }
  return +base.toFixed(3);
};

const totalStaffWeeklyWage = (staff?: Partial<Record<CoachRole, StaffCoach>>) =>
  +(Object.values(staff || {}).reduce((s, c) => s + (c?.wage || 0), 0)).toFixed(2);

const totalWeeklyWage = (players: Player[], staff?: Partial<Record<CoachRole, StaffCoach>>) =>
  +(players.reduce((s, p) => s + effectiveWage(p), 0) + totalStaffWeeklyWage(staff)).toFixed(2);

const renewBonusOf = (p: Player) => +(Math.max(0.2, Math.min(4.0, p.val * 0.08))).toFixed(1);
const retireOfferCost = (p: Player) => +(Math.max(0.5, Math.min(3.0, p.val * 0.3))).toFixed(1);

function hashStr(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  return h;
}

function mkCoach(role: CoachRole, starsOverride?: number): StaffCoach {
  const stars = clamp(starsOverride ?? rnd(1, 4), 1, 5);
  const age = rnd(33, 56);
  const wage = +(0.02 * Math.pow(stars, 1.45)).toFixed(2);
  const fee = +(0.35 * Math.pow(stars, 1.65)).toFixed(1);
  return { id: `coach-${uid()}`, name: `${pick(FIRST)} ${pick(LAST)}`, role, stars, yearsAtClub: 0, age, wage, fee };
}

function genCoachMarket(): StaffCoach[] {
  const list: StaffCoach[] = [];
  for (const r of COACH_ROLES) {
    list.push(mkCoach(r.role, rnd(1, 3)));
    list.push(mkCoach(r.role, rnd(2, 5)));
  }
  return list.sort((a, b) => b.stars - a.stars);
}

function defaultStaffForRating(rating: number): Partial<Record<CoachRole, StaffCoach>> {
  const baseStars = rating >= 84 ? 3 : rating >= 74 ? 2 : 1;
  return { assistant: mkCoach('assistant', baseStars), fitness: mkCoach('fitness', baseStars) };
}

function defaultSetPiecesForSquad(players: Player[]): SetPieceAssignments {
  const sorted = [...players].sort((a, b) => b.rating - a.rating);
  const leaders = [...players].sort((a, b) => (b.rating + b.age * 0.4) - (a.rating + a.age * 0.4));
  const setPieceCreators = [...players]
    .filter((p) => p.pos !== 'KL')
    .sort((a, b) => {
      const aBonus = (a.pos === 'OO' || a.pos === 'MO' || a.pos === 'SĞK' || a.pos === 'SLK' || a.pos === 'SĞB' || a.pos === 'SLB' ? 5 : 0) + (a.foot === 'Çift' ? 2 : 0);
      const bBonus = (b.pos === 'OO' || b.pos === 'MO' || b.pos === 'SĞK' || b.pos === 'SLK' || b.pos === 'SĞB' || b.pos === 'SLB' ? 5 : 0) + (b.foot === 'Çift' ? 2 : 0);
      return (b.rating + bBonus) - (a.rating + aBonus);
    });
  const penTakers = [...players]
    .filter((p) => p.pos !== 'KL')
    .sort((a, b) => {
      const aPen = a.pos === 'ST' || a.pos === 'OO' || a.pos === 'SĞK' || a.pos === 'SLK' ? 6 : 0;
      const bPen = b.pos === 'ST' || b.pos === 'OO' || b.pos === 'SĞK' || b.pos === 'SLK' ? 6 : 0;
      return (b.rating + bPen) - (a.rating + aPen);
    });
  const tallSetPiece = [...players]
    .filter((p) => p.pos !== 'KL')
    .sort((a, b) => (b.rating + (b.height || 180) * 0.15) - (a.rating + (a.height || 180) * 0.15));

  const takeIds = (arr: Player[], n: number) => arr.slice(0, n).map((p) => p.id);
  const fallback = takeIds(sorted, 5);

  return {
    captain: takeIds(leaders, 3).length ? takeIds(leaders, 3) : fallback.slice(0, 3),
    penalty: takeIds(penTakers, 5).length ? takeIds(penTakers, 5) : fallback,
    rightCorner: takeIds(setPieceCreators, 3).length ? takeIds(setPieceCreators, 3) : fallback.slice(0, 3),
    leftCorner: takeIds([...setPieceCreators].reverse(), 3).length ? takeIds([...setPieceCreators].reverse(), 3) : fallback.slice(0, 3),
    shortFreeKick: takeIds(setPieceCreators, 3).length ? takeIds(setPieceCreators, 3) : fallback.slice(0, 3),
    longFreeKick: takeIds(tallSetPiece, 3).length ? takeIds(tallSetPiece, 3) : fallback.slice(0, 3),
  };
}

function resolveOnPitchOrder(ids: string[], onPitch: Player[], fallbackPool: Player[]): Player[] {
  const byId = new Map<string, Player>();
  onPitch.forEach((p) => byId.set(p.id, p));

  const ordered: Player[] = [];
  for (const id of ids) {
    const found = byId.get(id);
    if (found && !ordered.some((x) => x.id === found.id)) ordered.push(found);
  }
  for (const p of [...onPitch, ...fallbackPool].sort((a, b) => eff(b) - eff(a))) {
    if (!ordered.some((x) => x.id === p.id)) ordered.push(p);
  }
  return ordered;
}

const POS_PHYSICAL_BASE: Record<Pos, { hMin: number; hMax: number; wOffset: number }> = {
  KL: { hMin: 186, hMax: 196, wOffset: -104 }, STP: { hMin: 184, hMax: 195, wOffset: -103 },
  SĞB: { hMin: 175, hMax: 186, wOffset: -106 }, SLB: { hMin: 174, hMax: 186, wOffset: -106 },
  ÖL: { hMin: 176, hMax: 189, wOffset: -105 }, MO: { hMin: 173, hMax: 185, wOffset: -106 },
  OO: { hMin: 170, hMax: 184, wOffset: -107 }, SĞK: { hMin: 171, hMax: 185, wOffset: -107 },
  SLK: { hMin: 171, hMax: 185, wOffset: -107 }, ST: { hMin: 178, hMax: 194, wOffset: -105 },
};

function defaultFootForPos(pos: Pos, seed = 0): Foot {
  const r = (Math.abs(seed) % 100) / 100;
  if (pos === 'SLB' || pos === 'SLK') return r < 0.62 ? 'Sol' : r < 0.88 ? 'Sağ' : 'Çift';
  if (pos === 'SĞB' || pos === 'SĞK') return r < 0.64 ? 'Sağ' : r < 0.90 ? 'Sol' : 'Çift';
  if (pos === 'OO' || pos === 'ST') return r < 0.68 ? 'Sağ' : r < 0.88 ? 'Sol' : 'Çift';
  return r < 0.76 ? 'Sağ' : r < 0.94 ? 'Sol' : 'Çift';
}

const DEFAULT_NATION_KEYS = [
  'Türkiye', 'İngiltere', 'İspanya', 'Almanya', 'İtalya', 'Fransa', 'Portekiz', 'Hollanda',
  'Belçika', 'Hırvatistan', 'Norveç', 'Danimarka', 'İsveç', 'Ukrayna', 'Polonya', 'Sırbistan',
  'Arjantin', 'Brezilya', 'Uruguay', 'Kolombiya', 'Fas', 'Senegal', 'Japonya', 'Güney Kore',
];

function defaultNationForSeed(seedKey: string): string {
  return DEFAULT_NATION_KEYS[hashStr(seedKey) % DEFAULT_NATION_KEYS.length];
}

function generatePhysicals(pos: Pos, seedKey?: string): { height: number; weight: number; foot: Foot } {
  const base = POS_PHYSICAL_BASE[pos] || POS_PHYSICAL_BASE.MO;
  if (seedKey) {
    const hHash = hashStr(`${seedKey}-h`);
    const wHash = hashStr(`${seedKey}-w`);
    const fHash = hashStr(`${seedKey}-f`);
    const span = Math.max(1, base.hMax - base.hMin + 1);
    const height = base.hMin + (hHash % span);
    const weight = clamp(height + base.wOffset + ((wHash % 7) - 3), 58, 102);
    return { height, weight, foot: defaultFootForPos(pos, fHash) };
  }
  const height = rnd(base.hMin, base.hMax);
  const weight = clamp(height + base.wOffset + rnd(-3, 3), 58, 102);
  return { height, weight, foot: defaultFootForPos(pos, rnd(1, 9999)) };
}

function isInvertedWinger(p: Player): boolean {
  return (p.pos === 'SĞK' && p.foot === 'Sol') || (p.pos === 'SLK' && p.foot === 'Sağ');
}

function isDirectWinger(p: Player): boolean {
  return (p.pos === 'SĞK' && p.foot === 'Sağ') || (p.pos === 'SLK' && p.foot === 'Sol');
}

function getPlayerArchetype(p: Player, lang: LangCode = 'tr'): { label: string; tone: 'gold' | 'green' | 'orange' | 'blue' } {
  const h = p.height || 180;
  const w = p.weight || 75;
  const bmiLike = w - (h - 100);

  if (p.pos === 'ST' && h >= 188) return { label: tArchetype(lang, 'tower_st'), tone: 'gold' };
  if (p.pos === 'ST' && h <= 178 && bmiLike <= -2) return { label: tArchetype(lang, 'agile_finisher'), tone: 'green' };
  if (p.pos === 'STP' && h >= 188) return { label: tArchetype(lang, 'aerial_cb'), tone: 'blue' };
  if (p.pos === 'STP' && bmiLike >= 3) return { label: tArchetype(lang, 'physical_cb'), tone: 'orange' };
  if (p.pos === 'KL' && h >= 191) return { label: tArchetype(lang, 'tall_gk'), tone: 'blue' };
  if ((p.pos === 'ÖL' || p.pos === 'MO') && (w >= 80 || bmiLike >= 2)) return { label: tArchetype(lang, 'ball_winner'), tone: 'orange' };
  if ((p.pos === 'SĞK' || p.pos === 'SLK') && isInvertedWinger(p)) return { label: tArchetype(lang, 'inverted_winger'), tone: 'gold' };
  if ((p.pos === 'SĞK' || p.pos === 'SLK') && isDirectWinger(p)) return { label: tArchetype(lang, 'direct_winger'), tone: 'green' };
  if ((p.pos === 'OO' || p.pos === 'MO') && h <= 177 && bmiLike <= -1) return { label: tArchetype(lang, 'agile_playmaker'), tone: 'green' };
  if (bmiLike >= 4) return { label: tArchetype(lang, 'strong_build'), tone: 'orange' };
  if (bmiLike <= -3) return { label: tArchetype(lang, 'agile_light'), tone: 'green' };
  return { label: tArchetype(lang, 'balanced_phys'), tone: 'blue' };
}
 // ---------- KISALTMALAR & 30 LOGO ÇEŞİDİ + GERÇEK KULÜP RENKLERİ ----------
const TEAM_SHORT_CODES: Record<string, string> = {
  'Blue Manchester': 'MCI', 'North London Gunners': 'ARS', 'Merseyside Reds': 'LIV', 'West London Blues': 'CHE',
  'Red Devils FC': 'MUN', 'North London Spurs': 'TOT', 'Black & White Castle': 'NEW', 'Birmingham Lions': 'AVL',
  'South Coast Seagulls': 'BHA', 'South London Eagles': 'CRY', 'AFC Cherry Grove': 'BOU', 'Beehive FC': 'BRE',
  'Cottagers Whites': 'FUL', 'Merseyside Blues': 'EVE', 'Sherwood Reds': 'NFO', 'Peacocks Whites': 'LEE',
  'AFC Black Cats': 'SUN', 'Tractor Boys FC': 'IPS', 'Sky Blues FC': 'COV', 'AFC Tigers': 'HUL',
  'Leicester Foxes': 'LEI', 'West Ham Hammers': 'WHU', 'Wolves Wanderers': 'WOL', 'Sheffield Blades': 'SHU',
  'Southampton Saints': 'SOU', 'Burnley Clarets': 'BUR', 'Watford Hornets': 'WAT', 'West Brom Baggies': 'WBA',
  'Norwich Canaries': 'NOR', 'Middlesbrough Boro': 'MID', 'Millwall Lions': 'MIL', 'Bristol Robins': 'BRC',
  'Blackburn Rovers': 'BLA', 'Stoke Potters': 'STK', 'Swansea Swans': 'SWA', 'Derby Rams': 'DER',
  'Preston Lilywhites': 'PNE', 'QPR Hoops': 'QPR', 'Portsmouth Pompey': 'POM', 'Sheffield Owls': 'SHW',
  "Oxford U's": 'OXF', 'Charlton Addicks': 'CHA', 'Wrexham Red Dragons': 'WRE', 'Bolton Trotters': 'BOL',
  'Royal Madrid CF': 'RMA', 'Barça F.C.': 'BAR', 'Atleti Colchoneros Madrid': 'ATM', 'Basque Lions FC': 'ATH',
  'La Real Txuri-Urdin': 'RSO', 'F.C. Villa Submari': 'VIL', 'Los Beticos': 'BET', 'F.C Nervion': 'SEV',
  'València Murciélagos F.C.': 'VAL', 'Vigo Celestes F.C.': 'CEL', 'Los Rojillos': 'OSA', 'Los Azulones': 'GET',
  'Vallecas Rayito': 'RAY', 'Los Pericos': 'ESP', 'Los Albiazules': 'ALA', 'Levante Granotas FC': 'LEV',
  'Elche Franjiverdes FC': 'ELC', 'Santander F.C.': 'RAC', 'La Coruña 1906': 'DEP', 'F.C. Malaga 1904': 'MLG',
  'Girona Blanquivermells FC': 'GIR', 'Mallorca Bermellones FC': 'MLL', 'Las Palmas Amarillos FC': 'LPA', 'Granada Nazaríes FC': 'GRA',
  'Almería Indálicos FC': 'ALM', 'Cádiz Submarino FC': 'CAD', 'Oviedo Carbayones FC': 'OVI', 'Sporting Rojiblancos FC': 'SPG',
  'Eibar Armeros FC': 'EIB', 'Tenerife Blanquiazules FC': 'TEN', 'Los Pucelanos': 'VLD', 'El Lega': 'LEG',
  'Burgos Blanquinegros FC': 'BUR', 'Albacete Queso Mecánico': 'ALB', 'Córdoba Califas FC': 'COR', 'Castellón Albinegros FC': 'CAS',
  'Eldense Azulgranas FC': 'ELD', 'Pirineos Tricolors FC': 'AND', 'Sabadell Arlequinados FC': 'SAB', 'Ceuta Caballas FC': 'CEU',
  'Celta Fortuna Celestes FC': 'CEL', 'Real Sociedad Sanse FC': 'RSO',
  'F.C. Bavyera Münih': 'FCB', 'BVB Yellow Wall': 'BVB', 'RB Roten Bullen': 'RBL', 'Bayer Werkself 04': 'B04',
  'VfB Schwaben 1893': 'VFB', 'Frankfurt Eagles': 'SGE', 'SCF Black Forest Eagles': 'SCF', 'TSG Hoffe 1899': 'TSG',
  'Borussia Fohlen': 'BMG', 'FSV Karevalsverein 05': 'M05', 'SV Werderaner': 'SVW', 'F.C. Fugger 1907': 'FCA',
  'Union Köpenick 1966': 'FCU', 'F.C. Effzeh 48': 'KOE', 'HSV Dino 1887': 'HSV', 'Knappen 04 F.C.': 'S04',
  'SC Ostwestfalen 07': 'SCP', 'SV Kaiserlinde 07': 'SVE',
  'Hertha Alte Dame FC': 'BSC', 'Nürnberg Clubberer FC': 'FCN', 'Magdeburg Bördebauern FC': 'FCM', 'Wolfsburg Wölfe SC': 'WOB',
  'Kaiserslautern Roten Teufel FC': 'FCK', 'Heidenheim Brenz FC': 'FCH', 'Hannover Roten FC': 'H96', 'Bielefeld Arminen FC': 'DSC',
  'Bochum Unabsteigbaren SC': 'BOC', 'St. Pauli Kiezkicker FC': 'FCSP', 'Dresden Dynamo SC': 'SGD', 'Braunschweig Löwen SC': 'EBS',
  'Osnabrück Lila-Weißen SC': 'VFL', 'Greuther Fürth Kleeblätter FC': 'SGF', 'Darmstadt Lilien SC': 'SVD', 'Karlsruhe Blau-Weiße SC': 'KSC',
  'Holstein Störche SC': 'KSV', 'Cottbus Lausitzer FC': 'FCE',
  'Lombardia Milano': 'INT', 'SSC Blue Napoli': 'NAP', 'Piemonte Calcio': 'JUV', 'Milano F.C.': 'MIL',
  'Bergamo Calcio F.C.': 'ATA', '1927 Roma F.C.': 'ROM', 'Latium F.C.': 'LAZ', 'Firenze Calcio': 'FIO',
  'Bologna Rossoblu 09': 'BOL', 'Torino Granata': 'TOR', 'Genova F.C.': 'GEN', 'Udine F.C.': 'UDI',
  'Sassuolo F.C.': 'SAS', 'Lario Como F.C.': 'COM', 'Frosinone Giallazzurri': 'FRO', 'Cagliari 1920': 'CAG',
  'Brianzoli Monza 1912': 'MON', 'Salento Lecce 1908': 'LEC', 'Venezia Laguna F.C.': 'VEN', 'Ducale Parma 1913': 'PAR',
  'Palermo Rosanero FC': 'PAL', 'Modena Canarini SC': 'MOD', 'Ascoli Picchio FC': 'ASC', 'Cesena Cavallucci FC': 'CES',
  'Avellino Lupi FC': 'AVE', 'Benevento Stregoni SC': 'BEN', 'Pisa Nerazzurri FC': 'PIS', 'Mantova Virgiliani FC': 'MAN',
  'Südtirol Biancorossi FC': 'FCS', 'Verona Gialloblù SC': 'VER', 'Padova Biancoscudati FC': 'PAD', 'Carrarese Apuani FC': 'CAR',
  'Cremonese Grigiorossi FC': 'CRE', 'Juve Stabia Vespe FC': 'JST', 'Sampdoria Blucerchiati FC': 'SAM', 'Virtus Entella Diavoli Neri FC': 'ENT',
  'Catanzaro Aquile FC': 'CAT', 'Arezzo Amaranto FC': 'ARE', 'Vicenza Biancorossi FC': 'VIC', 'Empoli Azzurri FC': 'EMP',
  'Paris Rouge Bleu': 'PSG', 'Marseille Phoceens FC': 'OM', 'Lyon Gones F.C.': 'OL', 'Monaco Rouge et Blanc': 'ASM',
  'Lille Nord Dogues': 'LIL', 'Lens Sang et Or': 'RCL', 'Nice aiglons F.C.': 'OGC', 'Rennes 1901': 'SRFC',
  'Strasbourg alsace': 'RCSA', 'Garonne Toulouse F.C.': 'TFC', 'Brest Armorique F.C.': 'SB29', 'La havre Normandie 72': 'HAC',
  'Lorient Merlus F.C.': 'FCL', 'Bourgogne Auxerre 1905': 'AJA', 'Angers anjou': 'SCO', 'Paris Sud Bleu F.C.': 'PFC',
  'Champagne Troyes F.C.': 'ESTAC', 'Le mans Sarthe': 'MFC',
  'Saint-Étienne Verts FC': 'ASSE', 'Nancy Chardons FC': 'ASNL', 'Montpellier Paillade SC': 'MHSC', 'Reims Champenois FC': 'SDR',
  'Metz Grenats FC': 'FCM', 'Pau Béarnais FC': 'PAU', 'Red Star Audoniens FC': 'RED', 'Annecy Reds FC': 'FCA',
  'Dijon Ducs FC': 'DFCO', 'Dunkerque Maritimes FC': 'USLD', 'Rodez Ruthénois FC': 'RAF', 'Nantes Canaris FC': 'FCN',
  'Guingamp Armor FC': 'EAG', "Boulogne Côte d'Opale FC": 'USBCO', 'Laval Tango FC': 'SLTF', 'Clermont Auvergnats FC': 'CF63',
  'Sochaux Lionceaux FC': 'FCSM', 'Grenoble Alpins FC': 'GF38',
  'Porto Dragões F.C.': 'FCP', 'Lisboa Águias 1904': 'SLB', 'Lisboa Leões 1906': 'SCP', 'Açores Bravos F.C.': 'SCD',
  'Arouca Lobos': 'FCA', 'Viseu Viriatos F.C.': 'ACV', 'Barcelos Galos F.C.': 'GIL', 'Braga 1921': 'SCB',
  'Moreira de Cónegos': 'MFC', 'Vila Nova Famalicão': 'FCF', 'Madeira Alvinegros': 'CDN', 'Ribatejo Alverca F.C.': 'FCA',
  'Amadora Tricolores': 'EST', 'Guimarães Conquistadores': 'VSC', 'Madeira leoes': 'CSM', 'Casapianos 1920': 'CPIAC',
  'Vila do Conde Rio': 'RAFC', 'Cascais Estoril F.C.': 'GDEP',
  'Eindhoven Boeren': 'PSV', 'Amsterdam Goden': 'AJA', 'Rotterdam Noord Kameraden': 'FEY', 'Utrecht Domsted': 'FCU',
  'Alkmaar Kaas F.C.': 'AZ', 'Twente Tukker F.C.': 'TWE', 'Deventer kowet eagles': 'GAE', 'Sparta Kasteel F.C.': 'SPA',
  'Heerenveen Frisia': 'SCH', 'Nijmegen Keizer F.C.': 'NEC', 'Zwolle Blauw F.C.': 'PEC', 'Sittard fortunezen': 'FOR',
  'Groningen Noorden F.C.': 'GRO', 'Velsen Telstar Leeuwen': 'TEL', 'Kralingen Excelsior': 'EXC',
  'Den Haag Ooievaar F.C.': 'ADO', 'Cambuur Leeuwarden': 'CAM', 'Tilburg Willem': 'WII',
  'Saint-Gilloise Union': 'USG', 'Brugge Blauw 1891': 'CLU', 'Charleroi Zèbres': 'CHA', 'Gent Buffalo F.C.': 'GNT',
  'Anderlecht Paars-Wit': 'AND', 'Genk Limburg Blauw': 'GNK', 'Liège Rouches': 'STA', 'Lommel Noord-Limburg': 'LOM',
  'Westerlo Kemphanen': 'WES', 'Beveren Leeuwen': 'BEV', 'Leuven Heverlee': 'OHL', 'Sint-Truiden Kanaries': 'STVV',
  'Antwerp Great Old': 'ANT', 'Brugge Groen 1899': 'CER', 'Waregem Essevee': 'ZWA', 'Mechelen Kakkers': 'KVM',
  'La Louvière Loups': 'RAAL', 'Kortrijk Kerels': 'KVK',
  'Galata 1905 F.C.': 'GS', 'Fener 1907 F.C.': 'FB', 'Beşiktaş 1903 F.C.': 'BJK', 'Trabzon 1967': 'TS',
  'Başakşehir F.C.': 'İBFK', 'Samsun 1965 F.C.': 'SAM', 'Göztepe 1925 F.C.': 'GÖZ', 'Konya 1922 F.C.': 'KON',
  'Alanya 1948 F.C.': 'ALN', 'Kasımpaşa 1921 F.C.': 'KSM', 'Rize 1953 F.C.': 'ÇRS', 'Gaziantep 1988': 'GFK',
  'Amed 1990 F.C.': 'AMD', 'Eyüp 1919 F.C.': 'EYP', 'Kocaeli Körfez F.C.': 'KOC', 'Ankara Gençler 1923': 'GENÇ',
  'Dadaşlar 1968 F.C.': 'ERZ', 'Çorum Hitit 1967': 'ÇOR', [ERZURUM_GENCLER_TEAM]: 'EÜG',
  'Bursa 1963 SC': 'BUR', 'Kayseri 1966 FC': 'KAY', 'Batman 1969 SC': 'BAT', 'Iğdır 2016 FK': 'IĞD',
  'Bodrum 1931 SC': 'BOD', 'Keçiören 1945 SC': 'KEÇ', 'Mardin 1969 SC': 'MAR', 'Esenler 1959 SC': 'ESE',
  'Antalya 1966 FC': 'ANT', 'Muğla 1967 SC': 'MUĞ', 'Karagümrük 1926 SC': 'FKG', 'Sarıyer 1940 FC': 'SAR',
  'Ümraniye 1938 SC': 'ÜMR', 'Manisa 1965 FC': 'MAN', 'Bandırma 1965 SC': 'BAN', 'Vanspor 1982 FC': 'VAN',
  'Pendik 1950 FC': 'PEN', 'Sivas 1967 SC': 'SİV', 'Bolu 1965 SC': 'BOL', 'İstanbul 1926 FC': 'İST',
  'Bern Young Boys SC': 'YB', 'Basel Rhine FC': 'FCB', 'Zurich Limmat SC': 'FCZ', 'Geneva Rhone FC': 'SFC',
  'Lugano Ceresio SC': 'FCL', 'St. Gallen Espen FC': 'FCSG', 'Sion Valais FC': 'FCS', 'Lucerne Vierwaldstätter FC': 'FCLU',
  'Winterthur Eulach SC': 'FCW', 'Lausanne Lake FC': 'LS', 'Yverdon Jura FC': 'YSC', 'Thunersee United': 'THU',
  'Zagreb Modri FC': 'GNK', 'Split Bili FC': 'HNK', 'Kvarner Bijeli SC': 'RIJ', 'Drava Bijelo-Plavi': 'OSI',
  'Kajzerica Lokosi': 'LOK', 'Varaždin Krojači FC': 'VAR', 'Koprivnica Farmaceuti': 'SLA', 'Turopolje Crveno-Plavi': 'GOR',
  'Pula Zeleno-Žuti': 'IST', 'Rudeš Plavo-Bijeli': 'RUD',
  'Bodø Yellow Storm': 'B/G', 'Stavanger Vikings FC': 'VIK', 'Lillestrøm Canaries FC': 'LSK', 'Trondheim Trolls FC': 'RBK',
  'Molde Blue Waves': 'MFK', 'Tromsø Polar Reds': 'TIL', 'Bergen Red Lions': 'SKB', 'Oslo Vålerenga Blues': 'VIF',
  'Sarpsborg 08 United': 'S08', 'Oslo KFUM Reds': 'KFUM', 'Hamar Green Lions': 'HAM', 'Fredrikstad Royals FC': 'FFK',
  'Sandefjord Mariners': 'SF', 'Kristiansund Owls': 'KBK', 'Aalesund Sun-Blues': 'AAFK', 'Kristiansand Start FC': 'IKS',
  'Copenhagen Lions FC': 'FCK', 'Midtjylland Wolves FC': 'FCM', 'Brøndby Yellow-Blues': 'BIF', 'Aarhus White Lions': 'AGF',
  'Nordsjælland Tigers': 'FCN', 'Viborg Green Army': 'VFF', 'Randers Horses FC': 'RFC', 'Silkeborg Lake Reds': 'SIF',
  'Odense Strikers FC': 'OB', 'Haderslev Sky-Blues': 'SJF', 'Lyngby Royal Blues': 'LBK', 'Horsens Yellows FC': 'ACH',
  'Salzburg Alps FC': 'RBS', 'Graz Blackies SC': 'STU', 'Vienna Rapidia SC': 'SCR', 'Vienna Austriana FC': 'FAK',
  'Linz Athletes FC': 'LASK', 'Wolfsberg Wolves SC': 'WAC', 'Hartberg Eagles FC': 'TSV', 'Wattens Tyrolians': 'WSG',
  'Linz Danube SC': 'BWL', 'Graz Devils SC': 'GAK', 'Mödling Admirals': 'ADM', 'Lustenau Rhine SC': 'ALU',
  'Malmö Diadem FC': 'MFF', 'Stockholm Gnaget FC': 'AIK', 'Djurgården Iron Stoves': 'DIF', 'Hammarby Bajen FC': 'HIF',
  'Gothenburg Angels FC': 'IFK', 'Gothenburg Hacken SC': 'BKH', 'Borg Elfs FC': 'IFE', 'Uppsala Siriuns FC': 'IKS',
  'Norrköping Pekings FC': 'IFK', 'Halmstad Bollklubben': 'HBK', 'Mjällby Islanders FC': 'MAIF', 'Västerås VSK FC': 'VSK',
  'Örgryte Society FC': 'ÖIS', 'Helsingborg Sound FC': 'HIF', 'Landskrona Sound FC': 'BOIS', 'Sundsvall Giffarna': 'GIF',
  'St. Petersburg Zenitians': 'ZEN', 'Moskva Dynamo Icons': 'DYN', 'Moskva Myaso SC': 'SPA', 'Krasnodar Bulls FC': 'KRA',
  'Moskva Konniki SC': 'CSK', 'Kazan Ruby Stones': 'RUB', 'Kaliningrad Baltics SC': 'BAL', 'Rostov Selmash Don': 'ROS',
  'Samara Krylya FC': 'KRY', 'Orenburg Gasmen FC': 'ORE', 'Moskva Parovozy SC': 'LOK', 'Grozny Wolves SC': 'AHM',
  'Makhachkala Caspian FC': 'DYN', 'Moskva Rodina SC': 'ROD', 'Tolyatti Volga Eagles': 'AKR', 'Voronej Fakel FC': 'FAK',
  'Donetsk Miners FC': 'SHA', 'Kyiv Dynamo FC': 'DYN', 'Odesa Sailors FC': 'CHO', 'Luhansk Dawn FC': 'ZOR',
  'Kharkiv Metalist 1925': 'MET', 'Kryvyi Rih Kryvbas FC': 'KRY', 'Zhytomyr Polissia FC': 'POL', 'Lviv Carpathians FC': 'KRP',
  'Kyiv Obolon Brewers': 'OBO', 'Kovalivka Kolos FC': 'KOL', 'Cherkasy LNZ FC': 'LNZ', 'Rivne Veres FC': 'VER',
  'Kyiv Leftbank FC': 'LBS', 'Dunaivtsi Epitsentr SC': 'EPI', 'Kudrivka Villagers FC': 'KUD', 'Chernivtsi Bukovyna SC': 'BUK',
  'Poznań Railwaymen SC': 'LPO', 'Zabrze Coalminers SC': 'GOR', 'Warsaw Legionaries FC': 'LEG', 'Gliwice Piastunki SC': 'PIA',
  'Szczecin Portowcy FC': 'POG', 'Kraków White Stars FC': 'WIS', 'Lubin Miedziowi SC': 'ZAG', 'Katowice Gieksa SC': 'GKS',
  'Białystok Jaga FC': 'JAG', 'Lublin Motorowcy FC': 'MOT', 'Kielce Scyzory SC': 'KOR', 'Łódź Widzewiacy FC': 'WID',
  'Kraków Pasy SC': 'CRA', 'Częstochowa Steelmen FC': 'RCZ', 'Płock Nafciarze SC': 'WIS', 'Radom Warchoły FC': 'RAD',
  'Wrocław Trójkolorowi SC': 'ŚLĄ', 'Kraków Wieczystemi FC': 'WIE',
  'Panathinaikos Trifilli FC': 'PAO', 'Olympiacos Thrylos FC': 'OLY', 'AEK Enosi FC': 'AEK', 'PAOK Dikefalos FC': 'PAOK',
  'Aris God FC': 'ARIS', 'OFI Omilos FC': 'OFI', 'Kifisia Northern FC': 'KIF', 'Iraklis Gireos FC': 'IRA',
  'Kalamata Mavri Thyella FC': 'KAL', 'Panetolikos Titormos FC': 'PAN', 'Asteras Arkades FC': 'AST', 'Atromitos Shepherd FC': 'ATR',
  'Levadiakos Parnassos FC': 'LEV', 'Volos Magnesia FC': 'VOL',
  'Red Star Delije FC': 'CZV', 'Partizan Grobari FC': 'PAR', 'Vojvodina Lale FC': 'VOJ', 'Čukarički Brđani SC': 'ČUK',
  'Radnički Đavoli FC': 'RKG', 'OFK Romantičari FC': 'OFK', 'Novi Pazar Plavi FC': 'NPZ', 'Mladost Plavi SC': 'MLA',
  'Radnički Real FC': 'RNI', 'Železničar Railwaymen SC': 'ŽEL', 'IMT Traktoristi FC': 'IMT', 'Radnik Radnici SC': 'RAD',
  'Mačva Provincijalci FC': 'MAČ', 'Zemun Taurunum FC': 'ZEM',
  'Slavia Sešívaní': 'SLA', 'Sparta Rudí': 'ACS', 'Viktoria Plzeňáci': 'PLZ', 'Baník Chachar': 'FCB',
  'Slovan Modrobílí': 'LIB', 'Slovácko Modrobílí': 'SLO', 'Mladá Boleslav Bruslaři': 'MBL', 'Sigma Hanáci': 'SIG',
  'Bohemians Klokani': 'BOH', 'Hradec Votroci': 'HK', 'Jablonec Stromovci': 'JAB', 'Teplice Skláři': 'TEP',
  'Pardubice Perníkáři': 'PCE', 'Zlín Ševci': 'ZLN', 'Zbrojovka Brněnští': 'ZBR', 'Artis Morava': 'ART',
  'FCSB Roș-Albaștri FC': 'FCSB', 'Universitatea Știința FC': 'UCV', 'CFR Feroviarii SC': 'CFR', 'Rapid Giuleșteni SC': 'RAP',
  'Dinamo Câinii FC': 'DIN', 'Cluj Șepcile Roșii FC': 'UCL', 'Farul Marinarii FC': 'FAR', 'Sepsi Secuii SC': 'SEP',
  'Oțelul Oțelarii SC': 'OTE', 'Petrolul Lupii SC': 'PET', 'UTA Bătrâna Doamnă FC': 'UTA', 'Botoșani Nordiștii FC': 'BOT',
  'Argeș Alb-Violeții SC': 'ARG', 'Corvinul Corbii FC': 'COR', 'Voluntari Ilfovenii FC': 'VOL', 'Csíkszereda Ciucanii FC': 'FKC',
  'Celtic Bhoys FC': 'CEL', 'Rangers Gers FC': 'RAN', 'Hearts Jambos FC': 'HRT', 'Aberdeen Dons FC': 'ABR',
  'Hibernian Hibees FC': 'HIB', 'Dundee United Terrors FC': 'DUN', 'Motherwell Well FC': 'MOT',
  'Kilmarnock Killie FC': 'KIL', 'St. Mirren Buddies FC': 'STM', 'Dundee Dark Blues FC': 'DND',
  'St. Johnstone Saints FC': 'STJ', 'Falkirk Bairns FC': 'FLK',
};

type CrestTheme = { primary: string; secondary: string; trim: string; styleId: LogoStyleId };

const THIRTY_LOGO_STYLES: LogoStyleId[] = [
  'c01_round_classic', 'c02_round_double_ring', 'c03_round_split_v', 'c04_round_split_h',
  'c05_round_stripes_v', 'c06_round_stripes_h', 'c07_flat_shield', 'c08_flat_shield_frame',
  'c09_flat_shield_split', 'c10_flat_shield_stripes', 'c11_flat_shield_top_band', 'c12_ellipse_classic',
  'c13_ellipse_split', 'c14_ellipse_frame', 'c15_ellipse_stripes', 'c16_diamond_square',
  'c17_diamond_split', 'c18_diamond_frame', 'c19_pennant_flag', 'c20_pennant_dual',
  'c21_pennant_stripes', 'c22_triangle_down', 'c23_triangle_up', 'c24_triangle_split',
  'c25_hexagon_badge', 'c26_hexagon_split', 'c27_octagon_badge', 'c28_arch_crest',
  'c29_medallion_belt', 'c30_pillar_emblem',
];

const TEAM_THEMES: Record<string, CrestTheme> = {
  // İngiltere (Özel logolar + Gerçek arma & forma renkleri)
  'Blue Manchester': { primary: '#6CABDD', secondary: '#1C2C5B', trim: '#D4AF37', styleId: 'c31_mci_crest' },
  'North London Gunners': { primary: '#EF0107', secondary: '#063672', trim: '#D4AF37', styleId: 'c32_ars_crest' },
  'Merseyside Reds': { primary: '#C8102E', secondary: '#FFFFFF', trim: '#00B2A9', styleId: 'c33_liv_crest' },
  'West London Blues': { primary: '#034694', secondary: '#FFFFFF', trim: '#034694', styleId: 'c34_che_crest' },
  'Red Devils FC': { primary: '#DA291C', secondary: '#FBE122', trim: '#141416', styleId: 'c35_mun_crest' },
  'North London Spurs': { primary: '#132257', secondary: '#FFFFFF', trim: '#132257', styleId: 'c36_tot_crest' },
  'Black & White Castle': { primary: '#141416', secondary: '#FFFFFF', trim: '#D4AF37', styleId: 'c62_new_crest' },
  'Birmingham Lions': { primary: '#670E36', secondary: '#95BFE5', trim: '#FEE505', styleId: 'c37_avl_crest' },
  'South Coast Seagulls': { primary: '#0057B8', secondary: '#FFFFFF', trim: '#FFCD00', styleId: 'c56_bha_crest' },
  'South London Eagles': { primary: '#1B458F', secondary: '#C4122E', trim: '#FFFFFF', styleId: 'c57_cry_crest' },
  'AFC Cherry Grove': { primary: '#DA291C', secondary: '#141416', trim: '#D4AF37', styleId: 'c61_bou_crest' },
  'Beehive FC': { primary: '#E30613', secondary: '#FFFFFF', trim: '#141416', styleId: 'c58_bre_crest' },
  'Cottagers Whites': { primary: '#FFFFFF', secondary: '#141416', trim: '#CC0000', styleId: 'c60_ful_crest' },
  'Merseyside Blues': { primary: '#003399', secondary: '#FFFFFF', trim: '#D4AF37', styleId: 'c52_eve_crest' },
  'Sherwood Reds': { primary: '#DD0000', secondary: '#FFFFFF', trim: '#FFFFFF', styleId: 'c39_nfo_crest' },
  'Peacocks Whites': { primary: '#FFFFFF', secondary: '#1D428A', trim: '#FFCD00', styleId: 'c55_lee_crest' },
  'AFC Black Cats': { primary: '#EB172B', secondary: '#FFFFFF', trim: '#141416', styleId: 'c53_sun_crest' },
  'Tractor Boys FC': { primary: '#0044A9', secondary: '#FFFFFF', trim: '#D4AF37', styleId: 'c59_ips_crest' },
  'Sky Blues FC': { primary: '#77C5E8', secondary: '#1B2E59', trim: '#FFFFFF', styleId: 'c54_cov_crest' },
  'AFC Tigers': { primary: '#141416', secondary: '#F5A12D', trim: '#F5A12D', styleId: 'c38_hul_crest' },

  // İngiltere 2. Lig — Gerçek armalara uyarlanmış özel tasarımlar
  'Leicester Foxes': { primary: '#003090', secondary: '#FDBE11', trim: '#FFFFFF', styleId: 'c40_div2_round_ring' },
  'West Ham Hammers': { primary: '#7A263A', secondary: '#1BB1E7', trim: '#F3D459', styleId: 'c41_div2_shield_band' },
  'Wolves Wanderers': { primary: '#FDB913', secondary: '#231F20', trim: '#231F20', styleId: 'c43_div2_hex_badge' },
  'Sheffield Blades': { primary: '#EE2737', secondary: '#FFFFFF', trim: '#141416', styleId: 'c42_div2_shield_stripes' },
  'Southampton Saints': { primary: '#D71920', secondary: '#FFFFFF', trim: '#141416', styleId: 'c42_div2_shield_stripes' },
  'Burnley Clarets': { primary: '#6C1D45', secondary: '#99D6EA', trim: '#FACC15', styleId: 'c41_div2_shield_band' },
  'Watford Hornets': { primary: '#FBEE23', secondary: '#ED2127', trim: '#111827', styleId: 'c40_div2_round_ring' },
  'West Brom Baggies': { primary: '#122F67', secondary: '#FFFFFF', trim: '#FFFFFF', styleId: 'c42_div2_shield_stripes' },
  'Norwich Canaries': { primary: '#FFF200', secondary: '#00A650', trim: '#00A650', styleId: 'c44_div2_ellipse_frame' },
  'Middlesbrough Boro': { primary: '#E11B22', secondary: '#FFFFFF', trim: '#FFFFFF', styleId: 'c41_div2_shield_band' },
  'Millwall Lions': { primary: '#001D5E', secondary: '#FFFFFF', trim: '#FFFFFF', styleId: 'c40_div2_round_ring' },
  'Bristol Robins': { primary: '#E21836', secondary: '#FFFFFF', trim: '#141416', styleId: 'c41_div2_shield_band' },
  'Blackburn Rovers': { primary: '#0056A6', secondary: '#FFFFFF', trim: '#D4AF37', styleId: 'c46_div2_sash_shield' },
  'Stoke Potters': { primary: '#E01E37', secondary: '#FFFFFF', trim: '#141416', styleId: 'c42_div2_shield_stripes' },
  'Swansea Swans': { primary: '#FFFFFF', secondary: '#141416', trim: '#D4AF37', styleId: 'c44_div2_ellipse_frame' },
  'Derby Rams': { primary: '#FFFFFF', secondary: '#141416', trim: '#141416', styleId: 'c40_div2_round_ring' },
  'Preston Lilywhites': { primary: '#FFFFFF', secondary: '#00285E', trim: '#00285E', styleId: 'c46_div2_sash_shield' },
  'QPR Hoops': { primary: '#1D5BA4', secondary: '#FFFFFF', trim: '#FFFFFF', styleId: 'c42_div2_shield_stripes' },
  'Portsmouth Pompey': { primary: '#001489', secondary: '#FFFFFF', trim: '#FACC15', styleId: 'c40_div2_round_ring' },
  'Sheffield Owls': { primary: '#005BAC', secondary: '#FFFFFF', trim: '#141416', styleId: 'c44_div2_ellipse_frame' },
  "Oxford U's": { primary: '#002147', secondary: '#FDE100', trim: '#FFFFFF', styleId: 'c45_div2_diamond_crest' },
  'Charlton Addicks': { primary: '#D4021D', secondary: '#FFFFFF', trim: '#141416', styleId: 'c41_div2_shield_band' },
  'Wrexham Red Dragons': { primary: '#E01E26', secondary: '#FFFFFF', trim: '#16A34A', styleId: 'c43_div2_hex_badge' },
  'Bolton Trotters': { primary: '#FFFFFF', secondary: '#003087', trim: '#E30613', styleId: 'c40_div2_round_ring' },

  // Almanya 2. Ligi (2. Bundesliga) — Gerçek armalara uyarlanmış özel tasarımlar
  'Hertha Alte Dame FC': { primary: '#005CA9', secondary: '#FFFFFF', trim: '#FFFFFF', styleId: 'c40_div2_round_ring' },
  'Nürnberg Clubberer FC': { primary: '#8B0000', secondary: '#FFFFFF', trim: '#141416', styleId: 'c40_div2_round_ring' },
  'Magdeburg Bördebauern FC': { primary: '#005CA9', secondary: '#FFFFFF', trim: '#E30613', styleId: 'c46_div2_sash_shield' },
  'Wolfsburg Wölfe SC': { primary: '#65B32E', secondary: '#FFFFFF', trim: '#141416', styleId: 'c41_div2_shield_band' },
  'Kaiserslautern Roten Teufel FC': { primary: '#E30613', secondary: '#FFFFFF', trim: '#141416', styleId: 'c40_div2_round_ring' },
  'Heidenheim Brenz FC': { primary: '#E2001A', secondary: '#004B93', trim: '#FFFFFF', styleId: 'c46_div2_sash_shield' },
  'Hannover Roten FC': { primary: '#00843D', secondary: '#FFFFFF', trim: '#141416', styleId: 'c40_div2_round_ring' },
  'Bielefeld Arminen FC': { primary: '#0055A4', secondary: '#FFFFFF', trim: '#141416', styleId: 'c46_div2_sash_shield' },
  'Bochum Unabsteigbaren SC': { primary: '#005CA9', secondary: '#FFFFFF', trim: '#FFFFFF', styleId: 'c40_div2_round_ring' },
  'St. Pauli Kiezkicker FC': { primary: '#5A3825', secondary: '#FFFFFF', trim: '#E30613', styleId: 'c45_div2_diamond_crest' },
  'Dresden Dynamo SC': { primary: '#FACC15', secondary: '#141416', trim: '#141416', styleId: 'c40_div2_round_ring' },
  'Braunschweig Löwen SC': { primary: '#FACC15', secondary: '#0038A8', trim: '#FFFFFF', styleId: 'c41_div2_shield_band' },
  'Osnabrück Lila-Weißen SC': { primary: '#5E278A', secondary: '#FFFFFF', trim: '#FFFFFF', styleId: 'c40_div2_round_ring' },
  'Greuther Fürth Kleeblätter FC': { primary: '#00853E', secondary: '#FFFFFF', trim: '#FFFFFF', styleId: 'c41_div2_shield_band' },
  'Darmstadt Lilien SC': { primary: '#004E9E', secondary: '#FFFFFF', trim: '#FFFFFF', styleId: 'c40_div2_round_ring' },
  'Karlsruhe Blau-Weiße SC': { primary: '#005CA9', secondary: '#FFFFFF', trim: '#FFFFFF', styleId: 'c40_div2_round_ring' },
  'Holstein Störche SC': { primary: '#004B93', secondary: '#FFFFFF', trim: '#E30613', styleId: 'c46_div2_sash_shield' },
  'Cottbus Lausitzer FC': { primary: '#E30613', secondary: '#FFFFFF', trim: '#141416', styleId: 'c41_div2_shield_band' },

  // Fransa 2. Ligi (Ligue 2) — Gerçek armalara uyarlanmış özel tasarımlar
  "Saint-Étienne Verts FC": { primary: '#007A3D', secondary: '#FFFFFF', trim: '#FFFFFF', styleId: 'c41_div2_shield_band' },
  'Nancy Chardons FC': { primary: '#E30613', secondary: '#FFFFFF', trim: '#141416', styleId: 'c46_div2_sash_shield' },
  'Montpellier Paillade SC': { primary: '#003087', secondary: '#F37021', trim: '#FFFFFF', styleId: 'c41_div2_shield_band' },
  'Reims Champenois FC': { primary: '#E30613', secondary: '#FFFFFF', trim: '#141416', styleId: 'c41_div2_shield_band' },
  'Metz Grenats FC': { primary: '#6A1B31', secondary: '#FFFFFF', trim: '#D4AF37', styleId: 'c40_div2_round_ring' },
  'Pau Béarnais FC': { primary: '#FACC15', secondary: '#003087', trim: '#FFFFFF', styleId: 'c41_div2_shield_band' },
  'Red Star Audoniens FC': { primary: '#00853E', secondary: '#FFFFFF', trim: '#FACC15', styleId: 'c40_div2_round_ring' },
  'Annecy Reds FC': { primary: '#E30613', secondary: '#FFFFFF', trim: '#141416', styleId: 'c41_div2_shield_band' },
  'Dijon Ducs FC': { primary: '#E30613', secondary: '#141416', trim: '#FFFFFF', styleId: 'c40_div2_round_ring' },
  'Dunkerque Maritimes FC': { primary: '#0055A4', secondary: '#FFFFFF', trim: '#FACC15', styleId: 'c41_div2_shield_band' },
  'Rodez Ruthénois FC': { primary: '#E30613', secondary: '#141416', trim: '#FFFFFF', styleId: 'c41_div2_shield_band' },
  'Nantes Canaris FC': { primary: '#FCE100', secondary: '#007A3D', trim: '#FFFFFF', styleId: 'c41_div2_shield_band' },
  'Guingamp Armor FC': { primary: '#E30613', secondary: '#141416', trim: '#FFFFFF', styleId: 'c42_div2_shield_stripes' },
  "Boulogne Côte d'Opale FC": { primary: '#E30613', secondary: '#FFFFFF', trim: '#141416', styleId: 'c41_div2_shield_band' },
  'Laval Tango FC': { primary: '#F37021', secondary: '#141416', trim: '#FFFFFF', styleId: 'c46_div2_sash_shield' },
  'Clermont Auvergnats FC': { primary: '#8B1E41', secondary: '#0055A4', trim: '#FFFFFF', styleId: 'c41_div2_shield_band' },
  'Sochaux Lionceaux FC': { primary: '#FACC15', secondary: '#004B93', trim: '#FFFFFF', styleId: 'c40_div2_round_ring' },
  'Grenoble Alpins FC': { primary: '#0055A4', secondary: '#FFFFFF', trim: '#16A34A', styleId: 'c41_div2_shield_band' },

  // İtalya 2. Ligi (Serie B) — Gerçek armalara uyarlanmış özel tasarımlar
  'Palermo Rosanero FC': { primary: '#E91E63', secondary: '#141416', trim: '#FACC15', styleId: 'c41_div2_shield_band' },
  'Modena Canarini SC': { primary: '#FACC15', secondary: '#004B93', trim: '#FFFFFF', styleId: 'c41_div2_shield_band' },
  'Ascoli Picchio FC': { primary: '#141416', secondary: '#FFFFFF', trim: '#E30613', styleId: 'c42_div2_shield_stripes' },
  'Cesena Cavallucci FC': { primary: '#FFFFFF', secondary: '#141416', trim: '#141416', styleId: 'c40_div2_round_ring' },
  'Avellino Lupi FC': { primary: '#00853E', secondary: '#FFFFFF', trim: '#FFFFFF', styleId: 'c41_div2_shield_band' },
  'Benevento Stregoni SC': { primary: '#8B1E41', secondary: '#FACC15', trim: '#FFFFFF', styleId: 'c42_div2_shield_stripes' },
  'Pisa Nerazzurri FC': { primary: '#004B93', secondary: '#141416', trim: '#FFFFFF', styleId: 'c42_div2_shield_stripes' },
  'Mantova Virgiliani FC': { primary: '#FFFFFF', secondary: '#E30613', trim: '#141416', styleId: 'c41_div2_shield_band' },
  'Südtirol Biancorossi FC': { primary: '#E30613', secondary: '#FFFFFF', trim: '#141416', styleId: 'c41_div2_shield_band' },
  'Verona Gialloblù SC': { primary: '#003087', secondary: '#FACC15', trim: '#FFFFFF', styleId: 'c41_div2_shield_band' },
  'Padova Biancoscudati FC': { primary: '#FFFFFF', secondary: '#E30613', trim: '#141416', styleId: 'c40_div2_round_ring' },
  'Carrarese Apuani FC': { primary: '#005CA9', secondary: '#FFFFFF', trim: '#141416', styleId: 'c41_div2_shield_band' },
  'Cremonese Grigiorossi FC': { primary: '#C8102E', secondary: '#94A3B8', trim: '#FFFFFF', styleId: 'c42_div2_shield_stripes' },
  'Juve Stabia Vespe FC': { primary: '#FACC15', secondary: '#004B93', trim: '#FFFFFF', styleId: 'c41_div2_shield_band' },
  'Sampdoria Blucerchiati FC': { primary: '#005CA9', secondary: '#FFFFFF', trim: '#E30613', styleId: 'c42_div2_shield_stripes' },
  'Virtus Entella Diavoli Neri FC': { primary: '#004B93', secondary: '#FFFFFF', trim: '#141416', styleId: 'c41_div2_shield_band' },
  'Catanzaro Aquile FC': { primary: '#E30613', secondary: '#FACC15', trim: '#FFFFFF', styleId: 'c41_div2_shield_band' },
  'Arezzo Amaranto FC': { primary: '#8B1E41', secondary: '#FFFFFF', trim: '#FACC15', styleId: 'c40_div2_round_ring' },
  'Vicenza Biancorossi FC': { primary: '#FFFFFF', secondary: '#E30613', trim: '#141416', styleId: 'c42_div2_shield_stripes' },
  'Empoli Azzurri FC': { primary: '#005CA9', secondary: '#FFFFFF', trim: '#FFFFFF', styleId: 'c40_div2_round_ring' },

  // İspanya 2. Ligi (Segunda División) — Gerçek armalara uyarlanmış özel tasarımlar
  'Girona Blanquivermells FC': { primary: '#CE1126', secondary: '#FFFFFF', trim: '#FACC15', styleId: 'c40_div2_round_ring' },
  'Mallorca Bermellones FC': { primary: '#E30613', secondary: '#141416', trim: '#FACC15', styleId: 'c41_div2_shield_band' },
  'Las Palmas Amarillos FC': { primary: '#FACC15', secondary: '#005CA9', trim: '#FFFFFF', styleId: 'c41_div2_shield_band' },
  'Granada Nazaríes FC': { primary: '#E30613', secondary: '#FFFFFF', trim: '#141416', styleId: 'c42_div2_shield_stripes' },
  'Almería Indálicos FC': { primary: '#E30613', secondary: '#FFFFFF', trim: '#141416', styleId: 'c42_div2_shield_stripes' },
  'Cádiz Submarino FC': { primary: '#FACC15', secondary: '#004B93', trim: '#FFFFFF', styleId: 'c41_div2_shield_band' },
  'Oviedo Carbayones FC': { primary: '#004B93', secondary: '#FFFFFF', trim: '#FACC15', styleId: 'c40_div2_round_ring' },
  'Sporting Rojiblancos FC': { primary: '#E30613', secondary: '#FFFFFF', trim: '#141416', styleId: 'c42_div2_shield_stripes' },
  'Eibar Armeros FC': { primary: '#A90432', secondary: '#004D98', trim: '#FFFFFF', styleId: 'c42_div2_shield_stripes' },
  'Tenerife Blanquiazules FC': { primary: '#FFFFFF', secondary: '#005CA9', trim: '#005CA9', styleId: 'c41_div2_shield_band' },
  'Los Pucelanos': { primary: '#5E278A', secondary: '#FFFFFF', trim: '#FFFFFF', styleId: 'c40_div2_round_ring' },
  'El Lega': { primary: '#FFFFFF', secondary: '#005CA9', trim: '#16A34A', styleId: 'c42_div2_shield_stripes' },
  'Burgos Blanquinegros FC': { primary: '#FFFFFF', secondary: '#141416', trim: '#141416', styleId: 'c41_div2_shield_band' },
  'Albacete Queso Mecánico': { primary: '#FFFFFF', secondary: '#E30613', trim: '#141416', styleId: 'c41_div2_shield_band' },
  'Córdoba Califas FC': { primary: '#00853E', secondary: '#FFFFFF', trim: '#141416', styleId: 'c42_div2_shield_stripes' },
  'Castellón Albinegros FC': { primary: '#141416', secondary: '#FFFFFF', trim: '#141416', styleId: 'c42_div2_shield_stripes' },
  'Eldense Azulgranas FC': { primary: '#A50044', secondary: '#004D98', trim: '#FFFFFF', styleId: 'c42_div2_shield_stripes' },
  'Pirineos Tricolors FC': { primary: '#FACC15', secondary: '#004B93', trim: '#E30613', styleId: 'c41_div2_shield_band' },
  'Sabadell Arlequinados FC': { primary: '#005CA9', secondary: '#FFFFFF', trim: '#141416', styleId: 'c42_div2_shield_stripes' },
  'Ceuta Caballas FC': { primary: '#FFFFFF', secondary: '#141416', trim: '#E30613', styleId: 'c41_div2_shield_band' },
  'Celta Fortuna Celestes FC': { primary: '#8AC3EE', secondary: '#FFFFFF', trim: '#E52521', styleId: 'c40_div2_round_ring' },
  'Real Sociedad Sanse FC': { primary: '#0067B1', secondary: '#FFFFFF', trim: '#D4AF37', styleId: 'c42_div2_shield_stripes' },

  // Türkiye Süper Lig & 1. Lig (Gerçek kulüp renkleri ve modern rozet formları)
  'Galata 1905 F.C.': { primary: '#A90432', secondary: '#FDB912', trim: '#FFFFFF', styleId: 'c13_ellipse_split' },
  'Fener 1907 F.C.': { primary: '#002D72', secondary: '#FFED00', trim: '#FFFFFF', styleId: 'c08_flat_shield_frame' },
  'Beşiktaş 1903 F.C.': { primary: '#141416', secondary: '#FFFFFF', trim: '#E30A17', styleId: 'c10_flat_shield_stripes' },
  'Trabzon 1967': { primary: '#631D3B', secondary: '#3BB0E5', trim: '#FFFFFF', styleId: 'c09_flat_shield_split' },
  'Başakşehir F.C.': { primary: '#F37021', secondary: '#13294B', trim: '#FFFFFF', styleId: 'c09_flat_shield_split' },
  'Samsun 1965 F.C.': { primary: '#E30613', secondary: '#FFFFFF', trim: '#141416', styleId: 'c05_round_stripes_v' },
  'Göztepe 1925 F.C.': { primary: '#FFD100', secondary: '#E30613', trim: '#FFFFFF', styleId: 'c09_flat_shield_split' },
  'Konya 1922 F.C.': { primary: '#007A3D', secondary: '#FFFFFF', trim: '#141416', styleId: 'c02_round_double_ring' },
  'Alanya 1948 F.C.': { primary: '#F37021', secondary: '#00843D', trim: '#FFFFFF', styleId: 'c09_flat_shield_split' },
  'Kasımpaşa 1921 F.C.': { primary: '#1B365D', secondary: '#FFFFFF', trim: '#38BDF8', styleId: 'c15_ellipse_stripes' },
  'Rize 1953 F.C.': { primary: '#007A3D', secondary: '#0077C8', trim: '#FFFFFF', styleId: 'c09_flat_shield_split' },
  'Gaziantep 1988': { primary: '#C8102E', secondary: '#141416', trim: '#FFFFFF', styleId: 'c05_round_stripes_v' },
  'Amed 1990 F.C.': { primary: '#007A3D', secondary: '#D52B1E', trim: '#FFFFFF', styleId: 'c03_round_split_v' },
  'Eyüp 1919 F.C.': { primary: '#5C2D91', secondary: '#FDB913', trim: '#FFFFFF', styleId: 'c08_flat_shield_frame' },
  'Kocaeli Körfez F.C.': { primary: '#007A3D', secondary: '#141416', trim: '#FFFFFF', styleId: 'c05_round_stripes_v' },
  'Ankara Gençler 1923': { primary: '#C8102E', secondary: '#141416', trim: '#FFFFFF', styleId: 'c09_flat_shield_split' },
  'Dadaşlar 1968 F.C.': { primary: '#005EB8', secondary: '#FFFFFF', trim: '#141416', styleId: 'c08_flat_shield_frame' },
  'Çorum Hitit 1967': { primary: '#C8102E', secondary: '#141416', trim: '#FACC15', styleId: 'c03_round_split_v' },
  'Bursa 1963 SC': { primary: '#00843D', secondary: '#FFFFFF', trim: '#FFFFFF', styleId: 'c08_flat_shield_frame' },
  'Kayseri 1966 FC': { primary: '#FFCD00', secondary: '#C8102E', trim: '#FFFFFF', styleId: 'c09_flat_shield_split' },
  'Antalya 1966 FC': { primary: '#E30613', secondary: '#FFFFFF', trim: '#FFFFFF', styleId: 'c05_round_stripes_v' },
  'Sivas 1967 SC': { primary: '#E30613', secondary: '#FFFFFF', trim: '#FFFFFF', styleId: 'c10_flat_shield_stripes' },
  'Karagümrük 1926 SC': { primary: '#E30613', secondary: '#141416', trim: '#FFFFFF', styleId: 'c10_flat_shield_stripes' },
  'Bodrum 1931 SC': { primary: '#007A3D', secondary: '#FFFFFF', trim: '#141416', styleId: 'c03_round_split_v' },
  [ERZURUM_GENCLER_TEAM]: { primary: '#DC2626', secondary: '#141416', trim: '#F8FAFC', styleId: 'c08_flat_shield_frame' },

  // İspanya
  'Royal Madrid CF': { primary: '#FFFFFF', secondary: '#FEBE10', trim: '#00529F', styleId: 'c02_round_double_ring' },
  'Barça F.C.': { primary: '#A50044', secondary: '#004D98', trim: '#EDBB00', styleId: 'c10_flat_shield_stripes' },
  'Atleti Colchoneros Madrid': { primary: '#CB3524', secondary: '#FFFFFF', trim: '#272E61', styleId: 'c10_flat_shield_stripes' },
  'Basque Lions FC': { primary: '#EE2523', secondary: '#FFFFFF', trim: '#141416', styleId: 'c10_flat_shield_stripes' },
  'La Real Txuri-Urdin': { primary: '#0067B1', secondary: '#FFFFFF', trim: '#D4AF37', styleId: 'c05_round_stripes_v' },
  'F.C. Villa Submari': { primary: '#FFE667', secondary: '#005187', trim: '#DA291C', styleId: 'c08_flat_shield_frame' },
  'Los Beticos': { primary: '#0BB363', secondary: '#FFFFFF', trim: '#D4AF37', styleId: 'c24_triangle_split' },
  'F.C Nervion': { primary: '#FFFFFF', secondary: '#D4021D', trim: '#D4AF37', styleId: 'c09_flat_shield_split' },
  'València Murciélagos F.C.': { primary: '#FFFFFF', secondary: '#141416', trim: '#FF7900', styleId: 'c08_flat_shield_frame' },
  'Vigo Celestes F.C.': { primary: '#8AC3EE', secondary: '#FFFFFF', trim: '#E52521', styleId: 'c08_flat_shield_frame' },

  // Almanya
  'F.C. Bavyera Münih': { primary: '#DC052D', secondary: '#0066B2', trim: '#FFFFFF', styleId: 'c02_round_double_ring' },
  'BVB Yellow Wall': { primary: '#FDE100', secondary: '#141416', trim: '#141416', styleId: 'c02_round_double_ring' },
  'RB Roten Bullen': { primary: '#DD0741', secondary: '#FFFFFF', trim: '#001F47', styleId: 'c13_ellipse_split' },
  'Bayer Werkself 04': { primary: '#E32221', secondary: '#141416', trim: '#FFFFFF', styleId: 'c02_round_double_ring' },
  'VfB Schwaben 1893': { primary: '#FFFFFF', secondary: '#E32219', trim: '#E32219', styleId: 'c29_medallion_belt' },
  'Frankfurt Eagles': { primary: '#E1000F', secondary: '#141416', trim: '#FFFFFF', styleId: 'c02_round_double_ring' },
  'SCF Black Forest Eagles': { primary: '#141416', secondary: '#FFFFFF', trim: '#E30613', styleId: 'c09_flat_shield_split' },
  'Borussia Fohlen': { primary: '#141416', secondary: '#FFFFFF', trim: '#16A34A', styleId: 'c17_diamond_split' },
  'SV Werderaner': { primary: '#1D9053', secondary: '#FFFFFF', trim: '#FFFFFF', styleId: 'c16_diamond_square' },
  'HSV Dino 1887': { primary: '#005CA9', secondary: '#FFFFFF', trim: '#141416', styleId: 'c18_diamond_frame' },
  'Knappen 04 F.C.': { primary: '#004D9D', secondary: '#FFFFFF', trim: '#FFFFFF', styleId: 'c02_round_double_ring' },

  // İtalya
  'Lombardia Milano': { primary: '#010E80', secondary: '#141416', trim: '#D4AF37', styleId: 'c02_round_double_ring' },
  'SSC Blue Napoli': { primary: '#12A0D7', secondary: '#003C82', trim: '#FFFFFF', styleId: 'c02_round_double_ring' },
  'Piemonte Calcio': { primary: '#141416', secondary: '#FFFFFF', trim: '#D4AF37', styleId: 'c10_flat_shield_stripes' },
  'Milano F.C.': { primary: '#FB090B', secondary: '#141416', trim: '#D4AF37', styleId: 'c15_ellipse_stripes' },
  'Bergamo Calcio F.C.': { primary: '#1E71B8', secondary: '#141416', trim: '#FFFFFF', styleId: 'c13_ellipse_split' },
  '1927 Roma F.C.': { primary: '#8E1F2F', secondary: '#F0BC42', trim: '#FFFFFF', styleId: 'c08_flat_shield_frame' },
  'Latium F.C.': { primary: '#87D8F7', secondary: '#FFFFFF', trim: '#1E3A8A', styleId: 'c08_flat_shield_frame' },
  'Firenze Calcio': { primary: '#482E92', secondary: '#FFFFFF', trim: '#D4AF37', styleId: 'c17_diamond_split' },
  'Bologna Rossoblu 09': { primary: '#1A2F48', secondary: '#A21C26', trim: '#FFFFFF', styleId: 'c15_ellipse_stripes' },
  'Torino Granata': { primary: '#8A1E03', secondary: '#FFFFFF', trim: '#D4AF37', styleId: 'c08_flat_shield_frame' },
  'Lario Como F.C.': { primary: '#0055A5', secondary: '#FFFFFF', trim: '#FFFFFF', styleId: 'c08_flat_shield_frame' },

  // Fransa, Portekiz, Hollanda, Belçika, İskoçya & Diğer Avrupa Devleri
  'Paris Rouge Bleu': { primary: '#004170', secondary: '#DA291C', trim: '#FFFFFF', styleId: 'c02_round_double_ring' },
  'Marseille Phoceens FC': { primary: '#FFFFFF', secondary: '#2FAEE0', trim: '#D4AF37', styleId: 'c07_flat_shield' },
  'Lyon Gones F.C.': { primary: '#FFFFFF', secondary: '#DA291C', trim: '#14387F', styleId: 'c08_flat_shield_frame' },
  'Monaco Rouge et Blanc': { primary: '#E51B22', secondary: '#FFFFFF', trim: '#D4AF37', styleId: 'c09_flat_shield_split' },
  'Lille Nord Dogues': { primary: '#E01E13', secondary: '#1E2A4A', trim: '#FFFFFF', styleId: 'c25_hexagon_badge' },
  'Lens Sang et Or': { primary: '#EC1C24', secondary: '#FFF200', trim: '#141416', styleId: 'c09_flat_shield_split' },
  'Nice aiglons F.C.': { primary: '#141416', secondary: '#E30613', trim: '#D4AF37', styleId: 'c15_ellipse_stripes' },
  'Porto Dragões F.C.': { primary: '#00428C', secondary: '#FFFFFF', trim: '#D4AF37', styleId: 'c02_round_double_ring' },
  'Lisboa Águias 1904': { primary: '#E30613', secondary: '#FFFFFF', trim: '#D4AF37', styleId: 'c08_flat_shield_frame' },
  'Lisboa Leões 1906': { primary: '#008057', secondary: '#FFFFFF', trim: '#D4AF37', styleId: 'c08_flat_shield_frame' },
  'Braga 1921': { primary: '#C8102E', secondary: '#FFFFFF', trim: '#D4AF37', styleId: 'c08_flat_shield_frame' },
  'Eindhoven Boeren': { primary: '#ED1C24', secondary: '#FFFFFF', trim: '#141416', styleId: 'c15_ellipse_stripes' },
  'Amsterdam Goden': { primary: '#FFFFFF', secondary: '#D2122E', trim: '#D2122E', styleId: 'c02_round_double_ring' },
  'Rotterdam Noord Kameraden': { primary: '#ED1C24', secondary: '#FFFFFF', trim: '#D4AF37', styleId: 'c03_round_split_v' },
  'Alkmaar Kaas F.C.': { primary: '#DB0021', secondary: '#FFFFFF', trim: '#141416', styleId: 'c09_flat_shield_split' },
  'Twente Tukker F.C.': { primary: '#E30613', secondary: '#FFFFFF', trim: '#FFFFFF', styleId: 'c07_flat_shield' },
  'Saint-Gilloise Union': { primary: '#FDE100', secondary: '#004C97', trim: '#FFFFFF', styleId: 'c12_ellipse_classic' },
  'Brugge Blauw 1891': { primary: '#005CA9', secondary: '#141416', trim: '#D4AF37', styleId: 'c10_flat_shield_stripes' },
  'Anderlecht Paars-Wit': { primary: '#50287D', secondary: '#FFFFFF', trim: '#D4AF37', styleId: 'c14_ellipse_frame' },
  'Gent Buffalo F.C.': { primary: '#00479C', secondary: '#FFFFFF', trim: '#FFFFFF', styleId: 'c02_round_double_ring' },
  'Genk Limburg Blauw': { primary: '#004C99', secondary: '#FFFFFF', trim: '#FFFFFF', styleId: 'c08_flat_shield_frame' },
  'Celtic Bhoys FC': { primary: '#018749', secondary: '#FFFFFF', trim: '#D4AF37', styleId: 'c06_round_stripes_h' },
  'Rangers Gers FC': { primary: '#1B458F', secondary: '#FFFFFF', trim: '#E30613', styleId: 'c02_round_double_ring' },
  'Hearts Jambos FC': { primary: '#7A1C3A', secondary: '#FFFFFF', trim: '#D4AF37', styleId: 'c08_flat_shield_frame' },
  'Bern Young Boys SC': { primary: '#FFCC00', secondary: '#141416', trim: '#FFFFFF', styleId: 'c02_round_double_ring' },
  'Basel Rhine FC': { primary: '#E30613', secondary: '#004A99', trim: '#D4AF37', styleId: 'c09_flat_shield_split' },
  'Zagreb Modri FC': { primary: '#004A99', secondary: '#FFFFFF', trim: '#E30613', styleId: 'c02_round_double_ring' },
  'Split Bili FC': { primary: '#FFFFFF', secondary: '#004A99', trim: '#E30613', styleId: 'c02_round_double_ring' },
  'Bodø Yellow Storm': { primary: '#FFDD00', secondary: '#141416', trim: '#141416', styleId: 'c08_flat_shield_frame' },
  'Copenhagen Lions FC': { primary: '#FFFFFF', secondary: '#004A99', trim: '#E30613', styleId: 'c02_round_double_ring' },
  'Salzburg Alps FC': { primary: '#E30613', secondary: '#FFFFFF', trim: '#D4AF37', styleId: 'c08_flat_shield_frame' },
  'Malmö Diadem FC': { primary: '#6CABDD', secondary: '#FFFFFF', trim: '#D4AF37', styleId: 'c08_flat_shield_frame' },
  'St. Petersburg Zenitians': { primary: '#009FE3', secondary: '#FFFFFF', trim: '#003C82', styleId: 'c02_round_double_ring' },
  'Donetsk Miners FC': { primary: '#F36F21', secondary: '#141416', trim: '#FFFFFF', styleId: 'c13_ellipse_split' },
  'Kyiv Dynamo FC': { primary: '#004A99', secondary: '#FFFFFF', trim: '#D4AF37', styleId: 'c17_diamond_split' },
  'Olympiacos Thrylos FC': { primary: '#D91E2A', secondary: '#FFFFFF', trim: '#D4AF37', styleId: 'c02_round_double_ring' },
  'Panathinaikos Trifilli FC': { primary: '#007A3D', secondary: '#FFFFFF', trim: '#FFFFFF', styleId: 'c02_round_double_ring' },
  'PAOK Dikefalos FC': { primary: '#141416', secondary: '#FFFFFF', trim: '#D4AF37', styleId: 'c10_flat_shield_stripes' },
  'Red Star Delije FC': { primary: '#E30613', secondary: '#FFFFFF', trim: '#D4AF37', styleId: 'c10_flat_shield_stripes' },
  'Partizan Grobari FC': { primary: '#141416', secondary: '#FFFFFF', trim: '#D4AF37', styleId: 'c15_ellipse_stripes' },
  'Slavia Sešívaní': { primary: '#E30613', secondary: '#FFFFFF', trim: '#FFFFFF', styleId: 'c03_round_split_v' },
  'Sparta Rudí': { primary: '#8E1F2F', secondary: '#FACC15', trim: '#1E3A8A', styleId: 'c08_flat_shield_frame' },
  'FCSB Roș-Albaștri FC': { primary: '#0038A8', secondary: '#CE1126', trim: '#FCD116', styleId: 'c09_flat_shield_split' },
};

const REAL_PALETTE_POOL: CrestTheme[] = [
  { primary: '#DC2626', secondary: '#FFFFFF', trim: '#141416', styleId: 'c63_world_club_crest' },
  { primary: '#1D4ED8', secondary: '#FFFFFF', trim: '#FACC15', styleId: 'c63_world_club_crest' },
  { primary: '#16A34A', secondary: '#FFFFFF', trim: '#141416', styleId: 'c63_world_club_crest' },
  { primary: '#FACC15', secondary: '#141416', trim: '#DC2626', styleId: 'c63_world_club_crest' },
  { primary: '#881337', secondary: '#38BDF8', trim: '#FFFFFF', styleId: 'c63_world_club_crest' },
  { primary: '#EA580C', secondary: '#1E3A8A', trim: '#FFFFFF', styleId: 'c63_world_club_crest' },
  { primary: '#141416', secondary: '#FFFFFF', trim: '#FACC15', styleId: 'c63_world_club_crest' },
  { primary: '#0284C7', secondary: '#FFFFFF', trim: '#141416', styleId: 'c63_world_club_crest' },
  { primary: '#7E22CE', secondary: '#FACC15', trim: '#FFFFFF', styleId: 'c63_world_club_crest' },
  { primary: '#FFFFFF', secondary: '#DC2626', trim: '#141416', styleId: 'c63_world_club_crest' },
];

const COUNTRY_FLAGS: Record<string, string> = {
  'İngiltere': '🏴󠁧󠁢󠁥󠁮󠁧󠁿', 'İspanya': '🇪🇸', 'Almanya': '🇩🇪', 'İtalya': '🇮🇹', 'Fransa': '🇫🇷',
  'Portekiz': '🇵🇹', 'Hollanda': '🇳🇱', 'Belçika': '🇧🇪', 'Türkiye': '🇹🇷', 'İsviçre': '🇨🇭',
  'Hırvatistan': '🇭🇷', 'Norveç': '🇳🇴', 'Danimarka': '🇩🇰', 'Avusturya': '🇦🇹', 'İsveç': '🇸🇪',
  'Rusya': '🇷🇺', 'Ukrayna': '🇺🇦', 'Polonya': '🇵🇱', 'Yunanistan': '🇬🇷', 'Sırbistan': '🇷🇸',
  'Çekya': '🇨🇿', 'Romanya': '🇷🇴', 'İskoçya': '🏴󠁧󠁢󠁳󠁣󠁴󠁿', 'Galler': '🏴󠁧󠁢󠁷󠁬󠁳󠁿', 'İrlanda': '🇮🇪',
  'Kuzey İrlanda': '🇬🇧', 'Macaristan': '🇭🇺', 'Slovakya': '🇸🇰', 'Slovenya': '🇸🇮', 'Arnavutluk': '🇦🇱',
  'Gürcistan': '🇬🇪', 'Finlandiya': '🇫🇮', 'İzlanda': '🇮🇸', 'Bosna-Hersek': '🇧🇦', 'Bosna Hersek': '🇧🇦',
  'Bulgaristan': '🇧🇬', 'Kuzey Makedonya': '🇲🇰', 'Makedonya': '🇲🇰', 'Karadağ': '🇲🇪', 'Kosova': '🇽🇰',
  'Azerbaycan': '🇦🇿', 'Ermenistan': '🇦🇲', 'Belarus': '🇧🇾', 'Estonya': '🇪🇪', 'Letonya': '🇱🇻',
  'Litvanya': '🇱🇹', 'Moldova': '🇲🇩', 'Kıbrıs': '🇨🇾', 'Lüksemburg': '🇱🇺', 'Malta': '🇲🇹',
  'Andorra': '🇦🇩', 'Faroe Adaları': '🇫🇴', 'Cebelitarık': '🇬🇮', 'Lihtenştayn': '🇱🇮', 'San Marino': '🇸🇲',
  'Kazakistan': '🇰🇿', 'Filistin': '🇵🇸', 'Arjantin': '🇦🇷', 'Brezilya': '🇧🇷', 'Uruguay': '🇺🇾',
  'Kolombiya': '🇨🇴', 'Ekvador': '🇪🇨', 'Şili': '🇨🇱', 'Paraguay': '🇵🇾', 'Peru': '🇵🇪',
  'Venezuela': '🇻🇪', 'Bolivya': '🇧🇴', 'ABD': '🇺🇸', 'Meksika': '🇲🇽', 'Kanada': '🇨🇦',
  'Kosta Rika': '🇨🇷', 'Panama': '🇵🇦', 'Jamaika': '🇯🇲', 'Honduras': '🇭🇳', 'El Salvador': '🇸🇻',
  'Guatemala': '🇬🇹', 'Küba': '🇨🇺', 'Haiti': '🇭🇹', 'Trinidad ve Tobago': '🇹🇹', 'Curaçao': '🇨🇼',
  'Surinam': '🇸🇷', 'Dominik Cumhuriyeti': '🇩🇴', 'Fas': '🇲🇦', 'Senegal': '🇸🇳', 'Mısır': '🇪🇬',
  'Nijerya': '🇳🇬', 'Fildişi Sahili': '🇨🇮', 'Cezayir': '🇩🇿', 'Tunus': '🇹🇳', 'Kamerun': '🇨🇲',
  'Gana': '🇬🇭', 'Güney Afrika': '🇿🇦', 'Mali': '🇲🇱', 'Burkina Faso': '🇧🇫', 'Gabon': '🇬🇦',
  'Gine': '🇬🇳', 'Gine-Bissau': '🇬🇼', 'Yeşil Burun Adaları': '🇨🇻', 'Demokratik Kongo': '🇨🇩',
  'Kongo DC': '🇨🇩', 'Kongo': '🇨🇬', 'Angola': '🇦🇴', 'Mozambik': '🇲🇿', 'Zambiya': '🇿🇲',
  'Zimbabve': '🇿🇼', 'Tanzanya': '🇹🇿', 'Kenya': '🇰🇪', 'Uganda': '🇺🇬', 'Libya': '🇱🇾',
  'Benin': '🇧🇯', 'Togo': '🇹🇬', 'Gambiya': '🇬🇲', 'Sierra Leone': '🇸🇱', 'Liberya': '🇱🇷',
  'Moritanya': '🇲🇷', 'Komorlar': '🇰🇲', 'Madagaskar': '🇲🇬', 'Ekvator Ginesi': '🇬🇶',
  'Orta Afrika Cumhuriyeti': '🇨🇫', 'Namibya': '🇳🇦', 'Ruanda': '🇷🇼', 'Burundi': '🇧🇮',
  'Japonya': '🇯🇵', 'Güney Kore': '🇰🇷', 'Avustralya': '🇦🇺', 'İran': '🇮🇷', 'Suudi Arabistan': '🇸🇦',
  'Katar': '🇶🇦', 'Özbekistan': '🇺🇿', 'Irak': '🇮🇶', 'Yeni Zelanda': '🇳🇿', 'Çin': '🇨🇳',
  'Hindistan': '🇮🇳', 'Ürdün': '🇯🇴', 'Suriye': '🇸🇾', 'Lübnan': '🇱🇧', 'BAE': '🇦🇪',
  'Umman': '🇴🇲', 'Bahreyn': '🇧🇭', 'Kuveyt': '🇰🇼', 'Endonezya': '🇮🇩', 'Tayland': '🇹🇭',
  'Vietnam': '🇻🇳', 'Malezya': '🇲🇾', 'Filipinler': '🇵🇭', 'Kuzey Kore': '🇰🇵', 'Kırgızistan': '🇰🇬',
  'Tacikistan': '🇹🇯', 'Türkmenistan': '🇹🇲',
};

function CountryFlag({ country }: { country: string }) {
  const emoji = COUNTRY_FLAGS[country] || '🏳️';
  return (
    <View style={{ width: 36, height: 26, borderRadius: 6, backgroundColor: '#0F172A', borderWidth: 1, borderColor: '#1E293B', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
      <Text style={{ fontSize: 18, lineHeight: 22 }}>{emoji}</Text>
    </View>
  );
}

// ---------- DİĞER LİGLER: GERÇEK KULÜP RENK & ARMA FORMUNA UYARLANMIŞ ÖZEL LOGOLAR ----------
// Her takım için: form (shape), zemin deseni (field), orta figür (emblem), renkler ve opsiyonel üst figür/bant/halka.
type RealCrestShape = 'round' | 'shield' | 'heater' | 'ellipse' | 'diamond' | 'hex' | 'square' | 'arch';
type RealCrestField =
  | 'solid' | 'stripes_v' | 'hoops' | 'split_v' | 'split_h' | 'quarters' | 'sash'
  | 'band_mid' | 'center_stripe' | 'cross' | 'checker' | 'tri_v' | 'tri_h' | 'diag';
type RealCrestEmblem =
  | 'none' | 'star' | 'ball' | 'crown' | 'tower' | 'eagle' | 'cross' | 'saltire'
  | 'clover' | 'anchor' | 'bull' | 'fleur' | 'wave';
type RealCrestTop = 'none' | 'star' | 'stars3' | 'crown' | 'cross';
type RealCrestSpec = {
  shape: RealCrestShape;
  field: RealCrestField;
  emblem: RealCrestEmblem;
  p: string; // ana renk
  s: string; // ikinci renk
  t: string; // çerçeve / detay rengi
  top?: RealCrestTop; // üst figür
  band?: string; // üst bant rengi
  ring?: boolean; // kalın dış halka
  ec?: string; // figür rengi
};
type RealCrestOpts = { top?: RealCrestTop; band?: string; ring?: boolean; ec?: string };

const rc = (
  shape: RealCrestShape,
  field: RealCrestField,
  emblem: RealCrestEmblem,
  p: string,
  s: string,
  t: string,
  o: RealCrestOpts = {}
): RealCrestSpec => ({ shape, field, emblem, p, s, t, ...o });

const RC_W = '#FFFFFF';
const RC_K = '#141416';
const RC_G = '#D4AF37';

const REAL_CLUB_CRESTS: Record<string, RealCrestSpec> = {
  // ===== İSPANYA ÜST LİGİ =====
  'Royal Madrid CF': rc('round', 'sash', 'none', RC_W, '#3D3C8E', RC_G, { top: 'crown', ring: true }),
  'Barça F.C.': rc('shield', 'stripes_v', 'ball', '#A50044', '#004D98', RC_G, { band: RC_W, top: 'cross', ec: '#EDBB00' }),
  'Atleti Colchoneros Madrid': rc('shield', 'stripes_v', 'none', '#CB3524', RC_W, '#272E61', { band: '#272E61', top: 'stars3' }),
  'Basque Lions FC': rc('shield', 'stripes_v', 'none', '#EE2523', RC_W, RC_K, { band: RC_W, top: 'cross' }),
  'La Real Txuri-Urdin': rc('round', 'stripes_v', 'none', '#0067B1', RC_W, RC_G, { top: 'crown', ring: true }),
  'F.C. Villa Submari': rc('shield', 'solid', 'none', '#FFE667', '#005187', '#005187', { band: '#005187', ring: true }),
  'Los Beticos': rc('arch', 'stripes_v', 'none', '#0BB363', RC_W, RC_G, { top: 'crown' }),
  'F.C Nervion': rc('shield', 'stripes_v', 'ball', '#D4021D', RC_W, RC_G, { band: RC_W, ec: '#D4021D' }),
  'València Murciélagos F.C.': rc('round', 'solid', 'eagle', RC_W, RC_K, '#FF7900', { ring: true, ec: RC_K }),
  'Vigo Celestes F.C.': rc('shield', 'solid', 'cross', '#8AC3EE', RC_W, '#E52521', { top: 'crown', ec: '#E52521' }),
  'Los Rojillos': rc('shield', 'solid', 'none', '#D91A21', '#0A346F', RC_G, { band: '#0A346F', top: 'crown' }),
  'Los Azulones': rc('round', 'solid', 'none', '#005999', RC_W, RC_W, { ring: true, top: 'crown' }),
  'Vallecas Rayito': rc('shield', 'sash', 'none', RC_W, '#E53027', RC_K),
  'Los Pericos': rc('ellipse', 'stripes_v', 'none', '#007FC8', RC_W, RC_G, { top: 'crown' }),
  'Los Albiazules': rc('shield', 'stripes_v', 'tower', '#0761AF', RC_W, RC_G, { band: RC_W, ec: '#0761AF' }),
  'Levante Granotas FC': rc('round', 'stripes_v', 'eagle', '#B4053F', '#004C99', RC_G, { ring: true, ec: RC_G }),
  'Elche Franjiverdes FC': rc('shield', 'band_mid', 'none', RC_W, '#05642C', '#05642C', { top: 'crown' }),
  'Santander F.C.': rc('shield', 'solid', 'none', RC_W, '#0A6338', '#0A6338', { band: '#0A6338', top: 'crown' }),
  'La Coruña 1906': rc('round', 'sash', 'none', RC_W, '#0055A4', RC_G, { top: 'crown', ring: true }),
  'F.C. Malaga 1904': rc('shield', 'stripes_v', 'none', '#0E8BCF', RC_W, RC_G, { top: 'crown' }),

  // ===== İSPANYA 2. LİGİ =====
  'Girona Blanquivermells FC': rc('shield', 'stripes_v', 'none', '#CE1126', RC_W, RC_G, { band: '#FCD116', top: 'crown' }),
  'Mallorca Bermellones FC': rc('round', 'solid', 'none', '#E30613', RC_K, RC_K, { ring: true, top: 'crown' }),
  'Las Palmas Amarillos FC': rc('round', 'split_h', 'none', '#FFE400', '#0047AB', '#0047AB', { ring: true }),
  'Granada Nazaríes FC': rc('shield', 'hoops', 'none', '#C8102E', RC_W, RC_G, { top: 'crown' }),
  'Almería Indálicos FC': rc('shield', 'stripes_v', 'none', '#EE1C25', RC_W, RC_K, { band: RC_W, top: 'star' }),
  'Cádiz Submarino FC': rc('shield', 'solid', 'none', '#FFE200', '#004B93', '#004B93', { band: '#004B93', top: 'crown' }),
  'Oviedo Carbayones FC': rc('shield', 'solid', 'cross', '#004B93', RC_W, RC_G, { top: 'crown', ec: RC_G }),
  'Sporting Rojiblancos FC': rc('shield', 'stripes_v', 'none', '#E30613', RC_W, RC_G, { top: 'crown' }),
  'Eibar Armeros FC': rc('shield', 'stripes_v', 'saltire', '#A90432', '#004D98', RC_W, { ec: RC_G }),
  'Tenerife Blanquiazules FC': rc('round', 'solid', 'none', RC_W, '#005CA9', '#005CA9', { ring: true, top: 'star' }),
  'Los Pucelanos': rc('shield', 'stripes_v', 'none', '#5E278A', RC_W, RC_G, { top: 'crown' }),
  'El Lega': rc('shield', 'stripes_v', 'none', RC_W, '#005CA9', '#16A34A', { ring: true }),
  'Burgos Blanquinegros FC': rc('shield', 'split_v', 'none', RC_W, RC_K, RC_K, { top: 'crown' }),
  'Albacete Queso Mecánico': rc('shield', 'solid', 'tower', RC_W, '#E30613', '#E30613', { band: '#E30613', ec: '#E30613' }),
  'Córdoba Califas FC': rc('shield', 'stripes_v', 'none', '#00853E', RC_W, RC_K),
  'Castellón Albinegros FC': rc('shield', 'stripes_v', 'none', RC_K, RC_W, RC_G),
  'Eldense Azulgranas FC': rc('shield', 'stripes_v', 'none', '#A50044', '#004D98', RC_W),
  'Pirineos Tricolors FC': rc('shield', 'tri_v', 'none', '#FACC15', '#0033A0', '#D50032'),
  'Sabadell Arlequinados FC': rc('shield', 'quarters', 'none', '#005CA9', RC_W, RC_K),
  'Ceuta Caballas FC': rc('shield', 'split_v', 'none', RC_W, RC_K, '#E30613', { top: 'crown' }),
  'Celta Fortuna Celestes FC': rc('shield', 'solid', 'cross', '#8AC3EE', RC_W, '#E52521', { ec: '#E52521' }),
  'Real Sociedad Sanse FC': rc('round', 'stripes_v', 'none', '#0067B1', RC_W, RC_G, { ring: true }),

  // ===== ALMANYA ÜST LİGİ =====
  'F.C. Bavyera Münih': rc('round', 'checker', 'none', '#0066B2', RC_W, '#DC052D', { ring: true }),
  'BVB Yellow Wall': rc('round', 'solid', 'none', '#FDE100', RC_K, RC_K, { ring: true }),
  'RB Roten Bullen': rc('ellipse', 'solid', 'bull', RC_W, '#DD0741', '#001F47', { ring: true, ec: '#DD0741' }),
  'Bayer Werkself 04': rc('round', 'solid', 'cross', '#E32221', RC_K, RC_K, { ring: true, ec: RC_W }),
  'VfB Schwaben 1893': rc('shield', 'band_mid', 'none', RC_W, '#E32219', RC_K),
  'Frankfurt Eagles': rc('round', 'solid', 'eagle', RC_W, RC_K, '#E1000F', { ring: true, ec: RC_K }),
  'SCF Black Forest Eagles': rc('shield', 'solid', 'eagle', '#E30613', RC_K, RC_K, { ring: true, ec: RC_W }),
  'TSG Hoffe 1899': rc('round', 'solid', 'none', '#1C63B7', RC_W, RC_W, { ring: true }),
  'Borussia Fohlen': rc('diamond', 'split_v', 'none', RC_K, RC_W, '#16A34A', { ring: true }),
  'FSV Karevalsverein 05': rc('square', 'solid', 'none', '#C3141E', RC_W, RC_W, { ring: true }),
  'SV Werderaner': rc('diamond', 'solid', 'none', '#1D9053', RC_W, RC_W, { ring: true }),
  'F.C. Fugger 1907': rc('shield', 'tri_v', 'none', '#BA3733', RC_W, '#46714D', { ring: true }),
  'Union Köpenick 1966': rc('shield', 'solid', 'none', '#EB1923', RC_W, '#FFD200', { band: RC_W }),
  'F.C. Effzeh 48': rc('shield', 'solid', 'tower', RC_W, '#ED1C24', '#ED1C24', { band: '#ED1C24', ec: '#ED1C24' }),
  'HSV Dino 1887': rc('diamond', 'quarters', 'none', RC_K, RC_W, '#005CA9', { ring: true }),
  'Knappen 04 F.C.': rc('round', 'solid', 'none', '#004D9D', RC_W, RC_W, { ring: true }),
  'SC Ostwestfalen 07': rc('round', 'split_v', 'none', '#005BAC', RC_K, RC_W, { ring: true }),
  'SV Kaiserlinde 07': rc('shield', 'split_v', 'none', RC_K, RC_W, RC_K),

  // ===== ALMANYA 2. LİGİ =====
  'Hertha Alte Dame FC': rc('square', 'hoops', 'none', '#005CA9', RC_W, '#005CA9', { ring: true }),
  'Nürnberg Clubberer FC': rc('round', 'solid', 'none', '#AA1124', RC_K, RC_K, { ring: true }),
  'Magdeburg Bördebauern FC': rc('round', 'solid', 'none', '#005CA9', RC_W, RC_W, { ring: true }),
  'Wolfsburg Wölfe SC': rc('round', 'solid', 'none', '#65B32E', RC_W, RC_W, { ring: true }),
  'Kaiserslautern Roten Teufel FC': rc('shield', 'solid', 'none', '#E30613', RC_W, RC_W, { ring: true, top: 'crown' }),
  'Heidenheim Brenz FC': rc('shield', 'split_v', 'none', '#E2001A', '#004B93', RC_W),
  'Hannover Roten FC': rc('round', 'solid', 'none', '#00843D', RC_W, RC_K, { ring: true }),
  'Bielefeld Arminen FC': rc('shield', 'solid', 'none', '#005CA9', RC_W, RC_K, { band: RC_W }),
  'Bochum Unabsteigbaren SC': rc('round', 'solid', 'none', '#005CA9', RC_W, RC_W, { ring: true }),
  'St. Pauli Kiezkicker FC': rc('shield', 'solid', 'tower', '#5A3825', RC_W, '#E30613', { ec: RC_W }),
  'Dresden Dynamo SC': rc('round', 'solid', 'none', '#FACC15', RC_K, RC_K, { ring: true }),
  'Braunschweig Löwen SC': rc('shield', 'solid', 'none', '#FACC15', '#0038A8', '#0038A8', { ring: true, top: 'crown' }),
  'Osnabrück Lila-Weißen SC': rc('round', 'solid', 'none', '#5E278A', RC_W, RC_W, { ring: true }),
  'Greuther Fürth Kleeblätter FC': rc('shield', 'solid', 'clover', '#00853E', RC_W, RC_W, { ec: RC_W }),
  'Darmstadt Lilien SC': rc('round', 'solid', 'fleur', '#004E9E', RC_W, RC_W, { ring: true, ec: RC_W }),
  'Karlsruhe Blau-Weiße SC': rc('round', 'solid', 'none', '#005CA9', RC_W, RC_W, { ring: true }),
  'Holstein Störche SC': rc('shield', 'tri_h', 'none', '#004B93', RC_W, '#E30613'),
  'Cottbus Lausitzer FC': rc('shield', 'split_h', 'none', '#E30613', RC_W, RC_K),

  // ===== İTALYA ÜST LİGİ =====
  'Lombardia Milano': rc('round', 'stripes_v', 'none', '#010E80', RC_K, RC_G, { ring: true }),
  'SSC Blue Napoli': rc('round', 'solid', 'none', '#12A0D7', RC_W, RC_W, { ring: true }),
  'Piemonte Calcio': rc('ellipse', 'stripes_v', 'none', RC_K, RC_W, RC_G, { top: 'star' }),
  'Milano F.C.': rc('ellipse', 'stripes_v', 'none', '#FB090B', RC_K, RC_G, { band: RC_W, top: 'cross' }),
  'Bergamo Calcio F.C.': rc('round', 'split_v', 'none', '#1E71B8', RC_K, RC_W, { ring: true }),
  '1927 Roma F.C.': rc('shield', 'solid', 'none', '#8E1F2F', '#F0BC42', '#F0BC42', { band: '#F0BC42', ring: true }),
  'Latium F.C.': rc('shield', 'split_h', 'eagle', '#87D8F7', RC_W, '#1E3A8A', { ec: '#1E3A8A' }),
  'Firenze Calcio': rc('shield', 'solid', 'fleur', '#482E92', RC_W, RC_W, { ring: true, ec: '#E30613' }),
  'Bologna Rossoblu 09': rc('shield', 'stripes_v', 'none', '#A21C26', '#1A2F48', RC_W, { band: RC_W, top: 'cross' }),
  'Torino Granata': rc('shield', 'solid', 'bull', '#8A1E03', RC_W, RC_G, { ec: RC_G }),
  'Genova F.C.': rc('shield', 'split_v', 'eagle', '#C8102E', '#002D62', RC_G, { ec: RC_G }),
  'Udine F.C.': rc('shield', 'stripes_v', 'none', RC_K, RC_W, RC_G, { ring: true }),
  'Sassuolo F.C.': rc('round', 'stripes_v', 'none', '#00A752', RC_K, RC_W, { ring: true }),
  'Lario Como F.C.': rc('shield', 'solid', 'none', '#0055A5', RC_W, RC_W, { ring: true }),
  'Frosinone Giallazzurri': rc('shield', 'split_v', 'none', '#FFE600', '#004A99', '#004A99'),
  'Cagliari 1920': rc('shield', 'split_v', 'cross', '#C8102E', '#002350', RC_W, { ec: RC_W }),
  'Brianzoli Monza 1912': rc('shield', 'split_h', 'none', RC_W, '#E30613', '#E30613'),
  'Salento Lecce 1908': rc('shield', 'stripes_v', 'none', '#FFED00', '#E30613', '#E30613'),
  'Venezia Laguna F.C.': rc('shield', 'solid', 'none', RC_K, '#00843D', '#F37021', { band: '#00843D', ring: true }),
  'Ducale Parma 1913': rc('shield', 'cross', 'none', '#004A99', '#FFE600', RC_W),

  // ===== İTALYA 2. LİGİ =====
  'Palermo Rosanero FC': rc('shield', 'solid', 'eagle', '#E91E63', RC_K, RC_K, { ec: RC_K }),
  'Modena Canarini SC': rc('shield', 'split_h', 'none', '#FACC15', '#004B93', '#004B93', { top: 'crown' }),
  'Ascoli Picchio FC': rc('shield', 'stripes_v', 'none', RC_K, RC_W, '#E30613'),
  'Cesena Cavallucci FC': rc('round', 'solid', 'wave', RC_W, RC_K, RC_K, { ring: true, ec: RC_K }),
  'Avellino Lupi FC': rc('shield', 'solid', 'none', '#00853E', RC_W, RC_W, { ring: true }),
  'Benevento Stregoni SC': rc('shield', 'stripes_v', 'none', '#FACC15', '#C8102E', RC_W),
  'Pisa Nerazzurri FC': rc('shield', 'stripes_v', 'cross', '#004B93', RC_K, RC_W, { ec: RC_W }),
  'Mantova Virgiliani FC': rc('shield', 'band_mid', 'none', RC_W, '#E30613', RC_K),
  'Südtirol Biancorossi FC': rc('shield', 'split_h', 'none', '#E30613', RC_W, RC_K),
  'Verona Gialloblù SC': rc('shield', 'split_v', 'none', '#003087', '#FACC15', RC_W, { top: 'crown' }),
  'Padova Biancoscudati FC': rc('heater', 'cross', 'none', RC_W, '#E30613', '#E30613'),
  'Carrarese Apuani FC': rc('shield', 'split_v', 'none', '#FACC15', '#005CA9', RC_W),
  'Cremonese Grigiorossi FC': rc('shield', 'stripes_v', 'none', '#C8102E', '#94A3B8', RC_W),
  'Juve Stabia Vespe FC': rc('shield', 'split_h', 'none', '#FACC15', '#004B93', RC_W),
  'Sampdoria Blucerchiati FC': rc('shield', 'band_mid', 'none', '#005CA9', RC_W, '#E30613'),
  'Virtus Entella Diavoli Neri FC': rc('shield', 'hoops', 'none', RC_W, '#4FA3DD', '#004B93'),
  'Catanzaro Aquile FC': rc('shield', 'split_v', 'eagle', '#FACC15', '#E30613', RC_K, { ec: RC_K }),
  'Arezzo Amaranto FC': rc('round', 'solid', 'none', '#8B1E41', RC_W, RC_W, { ring: true }),
  'Vicenza Biancorossi FC': rc('shield', 'stripes_v', 'none', RC_W, '#E30613', RC_K),
  'Empoli Azzurri FC': rc('round', 'solid', 'none', '#005CA9', RC_W, RC_W, { ring: true }),

  // ===== FRANSA ÜST LİGİ =====
  'Paris Rouge Bleu': rc('round', 'solid', 'tower', '#004170', '#DA291C', RC_W, { ring: true, ec: '#DA291C' }),
  'Marseille Phoceens FC': rc('shield', 'solid', 'none', RC_W, '#2FAEE0', '#2FAEE0', { top: 'star' }),
  'Lyon Gones F.C.': rc('shield', 'solid', 'none', RC_W, '#DA291C', '#14387F', { band: '#DA291C', ring: true }),
  'Monaco Rouge et Blanc': rc('shield', 'diag', 'none', '#E51B22', RC_W, RC_G, { top: 'crown' }),
  'Lille Nord Dogues': rc('hex', 'solid', 'none', '#E01E13', '#1E2A4A', '#1E2A4A', { band: '#1E2A4A', ring: true }),
  'Lens Sang et Or': rc('shield', 'stripes_v', 'none', '#EC1C24', '#FFF200', RC_K),
  'Nice aiglons F.C.': rc('shield', 'stripes_v', 'eagle', '#E30613', RC_K, RC_G, { ec: RC_G }),
  'Rennes 1901': rc('round', 'split_h', 'none', '#E13327', RC_K, RC_W, { ring: true }),
  'Strasbourg alsace': rc('shield', 'sash', 'none', '#009FE3', RC_W, RC_W),
  'Garonne Toulouse F.C.': rc('shield', 'solid', 'cross', '#6A2C91', RC_W, RC_W, { ec: RC_W }),
  'Brest Armorique F.C.': rc('round', 'solid', 'anchor', '#E30613', RC_W, RC_W, { ring: true, ec: RC_W }),
  'La havre Normandie 72': rc('shield', 'split_v', 'none', '#7AB4E0', '#1E3A64', '#1E3A64'),
  'Lorient Merlus F.C.': rc('shield', 'solid', 'wave', '#F37021', RC_K, RC_K, { ec: RC_K }),
  'Bourgogne Auxerre 1905': rc('shield', 'sash', 'none', RC_W, '#0055A4', '#0055A4'),
  'Angers anjou': rc('shield', 'stripes_v', 'none', RC_K, RC_W, RC_K),
  'Paris Sud Bleu F.C.': rc('round', 'solid', 'none', '#1C3F7C', '#7FB2E5', '#7FB2E5', { ring: true }),
  'Champagne Troyes F.C.': rc('shield', 'solid', 'none', '#0055A4', RC_W, RC_W, { ring: true }),
  'Le mans Sarthe': rc('round', 'split_h', 'none', '#E30613', '#FACC15', RC_W, { ring: true }),

  // ===== FRANSA 2. LİGİ =====
  'Saint-Étienne Verts FC': rc('shield', 'solid', 'none', '#007A3D', RC_W, RC_W, { ring: true, top: 'star' }),
  'Nancy Chardons FC': rc('shield', 'sash', 'none', '#E30613', RC_W, RC_K, { top: 'cross' }),
  'Montpellier Paillade SC': rc('shield', 'split_v', 'none', '#003087', '#F37021', RC_W),
  'Reims Champenois FC': rc('shield', 'split_h', 'none', '#E30613', RC_W, RC_K),
  'Metz Grenats FC': rc('round', 'solid', 'cross', '#6A1B31', RC_W, RC_G, { ring: true, ec: RC_W }),
  'Pau Béarnais FC': rc('shield', 'split_h', 'none', '#FACC15', '#003087', RC_W),
  'Red Star Audoniens FC': rc('round', 'solid', 'star', '#00853E', RC_W, RC_W, { ring: true, ec: '#E30613' }),
  'Annecy Reds FC': rc('shield', 'solid', 'none', '#E30613', RC_W, RC_W, { band: RC_W }),
  'Dijon Ducs FC': rc('round', 'split_v', 'none', '#E30613', RC_K, RC_W, { ring: true }),
  'Dunkerque Maritimes FC': rc('shield', 'solid', 'anchor', '#0055A4', RC_W, RC_W, { ec: RC_W }),
  'Rodez Ruthénois FC': rc('shield', 'split_v', 'none', '#E30613', '#FACC15', RC_K),
  'Nantes Canaris FC': rc('shield', 'solid', 'none', '#FCE100', '#007A3D', '#007A3D', { band: '#007A3D', ring: true }),
  'Guingamp Armor FC': rc('shield', 'stripes_v', 'none', '#E30613', RC_K, RC_W),
  "Boulogne Côte d'Opale FC": rc('shield', 'solid', 'wave', '#E30613', RC_W, RC_W, { ec: RC_W }),
  'Laval Tango FC': rc('shield', 'sash', 'none', '#F37021', RC_K, RC_K),
  'Clermont Auvergnats FC': rc('shield', 'split_v', 'none', '#8B1E41', '#0055A4', RC_W),
  'Sochaux Lionceaux FC': rc('round', 'split_h', 'none', '#FACC15', '#004B93', RC_W, { ring: true }),
  'Grenoble Alpins FC': rc('shield', 'split_h', 'none', '#0055A4', RC_W, '#16A34A'),

  // ===== PORTEKİZ ÜST LİGİ =====
  'Porto Dragões F.C.': rc('shield', 'solid', 'ball', RC_W, '#00428C', '#00428C', { band: '#00428C', top: 'crown', ring: true, ec: '#00428C' }),
  'Lisboa Águias 1904': rc('round', 'solid', 'eagle', '#E30613', RC_W, RC_G, { ring: true, ec: RC_G }),
  'Lisboa Leões 1906': rc('shield', 'hoops', 'none', '#008057', RC_W, RC_G, { ring: true, top: 'crown' }),
  'Açores Bravos F.C.': rc('shield', 'solid', 'none', '#D52B1E', RC_W, RC_W, { ring: true }),
  'Arouca Lobos': rc('round', 'split_h', 'none', '#FACC15', '#004B93', RC_W, { ring: true }),
  'Viseu Viriatos F.C.': rc('shield', 'solid', 'none', RC_K, RC_W, RC_W, { band: RC_W }),
  'Barcelos Galos F.C.': rc('shield', 'split_v', 'none', '#D52B1E', '#004B93', RC_W),
  'Braga 1921': rc('shield', 'solid', 'none', '#C8102E', RC_W, RC_G, { band: RC_W, top: 'crown' }),
  'Moreira de Cónegos': rc('shield', 'split_v', 'none', '#00853E', RC_W, RC_W),
  'Vila Nova Famalicão': rc('shield', 'solid', 'none', '#004B93', RC_W, RC_W, { band: RC_W }),
  'Madeira Alvinegros': rc('shield', 'stripes_v', 'none', RC_K, RC_W, RC_G),
  'Ribatejo Alverca F.C.': rc('round', 'solid', 'none', '#004B93', RC_W, '#E30613', { ring: true }),
  'Amadora Tricolores': rc('shield', 'tri_v', 'none', '#E30613', RC_W, '#00853E'),
  'Guimarães Conquistadores': rc('shield', 'solid', 'tower', RC_W, RC_K, RC_K, { ring: true, ec: RC_K }),
  'Madeira leoes': rc('shield', 'split_v', 'none', '#00853E', '#E30613', RC_W),
  'Casapianos 1920': rc('shield', 'split_v', 'none', RC_K, RC_W, RC_K),
  'Vila do Conde Rio': rc('shield', 'stripes_v', 'wave', '#00853E', RC_W, RC_W, { ec: RC_W }),
  'Cascais Estoril F.C.': rc('round', 'split_h', 'none', '#FACC15', '#004B93', RC_W, { ring: true }),

  // ===== HOLLANDA ÜST LİGİ =====
  'Eindhoven Boeren': rc('shield', 'stripes_v', 'none', '#ED1C24', RC_W, RC_K),
  'Amsterdam Goden': rc('ellipse', 'solid', 'none', RC_W, '#D2122E', '#D2122E', { ring: true }),
  'Rotterdam Noord Kameraden': rc('shield', 'split_v', 'none', RC_W, '#ED1C24', RC_G),
  'Utrecht Domsted': rc('round', 'solid', 'tower', '#E30613', RC_W, RC_W, { ring: true, ec: RC_W }),
  'Alkmaar Kaas F.C.': rc('round', 'split_v', 'none', '#DB0021', RC_W, RC_K, { ring: true }),
  'Twente Tukker F.C.': rc('round', 'solid', 'none', '#E30613', RC_W, RC_W, { ring: true }),
  'Deventer kowet eagles': rc('shield', 'split_h', 'eagle', '#E30613', '#FACC15', RC_K, { ec: RC_K }),
  'Sparta Kasteel F.C.': rc('shield', 'stripes_v', 'tower', '#E30613', RC_W, RC_K, { band: RC_W, ec: RC_K }),
  'Heerenveen Frisia': rc('shield', 'stripes_v', 'none', '#005CA9', RC_W, '#E30613', { ring: true }),
  'Nijmegen Keizer F.C.': rc('shield', 'tri_v', 'none', '#E30613', RC_K, '#00853E'),
  'Zwolle Blauw F.C.': rc('round', 'solid', 'none', '#005CA9', RC_W, RC_W, { ring: true }),
  'Sittard fortunezen': rc('shield', 'split_h', 'none', '#FACC15', '#00853E', '#00853E'),
  'Groningen Noorden F.C.': rc('round', 'solid', 'none', '#00853E', RC_W, RC_W, { ring: true }),
  'Velsen Telstar Leeuwen': rc('shield', 'solid', 'star', RC_W, '#004B93', '#004B93', { ec: '#004B93' }),
  'Kralingen Excelsior': rc('shield', 'split_v', 'none', '#E30613', RC_K, RC_W),
  'Den Haag Ooievaar F.C.': rc('shield', 'split_v', 'none', '#00853E', '#FACC15', RC_W),
  'Cambuur Leeuwarden': rc('shield', 'split_h', 'none', '#FACC15', '#004B93', RC_W),
  'Tilburg Willem': rc('shield', 'tri_v', 'none', '#E30613', RC_W, '#004B93', { top: 'crown' }),

  // ===== BELÇİKA ÜST LİGİ =====
  'Saint-Gilloise Union': rc('round', 'split_h', 'none', '#FDE100', '#004C97', RC_W, { ring: true }),
  'Brugge Blauw 1891': rc('round', 'stripes_v', 'none', '#005CA9', RC_K, RC_G, { ring: true }),
  'Charleroi Zèbres': rc('shield', 'stripes_v', 'none', RC_K, RC_W, RC_K),
  'Gent Buffalo F.C.': rc('round', 'solid', 'none', '#00479C', RC_W, RC_W, { ring: true }),
  'Anderlecht Paars-Wit': rc('ellipse', 'solid', 'none', '#50287D', RC_W, RC_G, { ring: true, top: 'crown' }),
  'Genk Limburg Blauw': rc('shield', 'solid', 'none', '#004C99', RC_W, RC_W, { band: RC_W }),
  'Liège Rouches': rc('shield', 'solid', 'none', '#E30613', RC_W, RC_W, { ring: true }),
  'Lommel Noord-Limburg': rc('shield', 'split_v', 'none', '#00853E', RC_W, RC_K),
  'Westerlo Kemphanen': rc('shield', 'split_h', 'none', '#FACC15', '#004B93', RC_W),
  'Beveren Leeuwen': rc('round', 'split_h', 'none', '#FACC15', '#004B93', RC_W, { ring: true }),
  'Leuven Heverlee': rc('shield', 'solid', 'none', RC_W, '#00853E', '#E30613', { band: '#00853E' }),
  'Sint-Truiden Kanaries': rc('shield', 'split_h', 'none', '#FACC15', '#004B93', '#004B93'),
  'Antwerp Great Old': rc('round', 'split_v', 'none', '#E30613', RC_W, RC_G, { ring: true }),
  'Brugge Groen 1899': rc('shield', 'stripes_v', 'none', '#00853E', RC_K, RC_W),
  'Waregem Essevee': rc('shield', 'split_v', 'none', '#E30613', '#00853E', RC_W),
  'Mechelen Kakkers': rc('shield', 'stripes_v', 'none', '#FACC15', '#E30613', RC_K),
  'La Louvière Loups': rc('shield', 'split_v', 'none', '#00853E', RC_W, RC_K),
  'Kortrijk Kerels': rc('shield', 'split_h', 'none', '#E30613', RC_W, RC_K),

  // ===== TÜRKİYE SÜPER LİG =====
  'Galata 1905 F.C.': rc('round', 'split_v', 'none', '#FDB912', '#A90432', RC_W, { ring: true }),
  'Fener 1907 F.C.': rc('round', 'stripes_v', 'none', '#FFED00', '#002D72', '#002D72', { band: RC_W, ring: true }),
  'Beşiktaş 1903 F.C.': rc('heater', 'stripes_v', 'none', RC_K, RC_W, RC_K, { band: '#E30A17', top: 'star' }),
  'Trabzon 1967': rc('shield', 'stripes_v', 'none', '#631D3B', '#3BB0E5', RC_W),
  'Başakşehir F.C.': rc('round', 'split_h', 'none', '#F37021', '#13294B', RC_W, { ring: true }),
  'Samsun 1965 F.C.': rc('round', 'solid', 'none', '#E30613', RC_W, RC_W, { ring: true }),
  'Göztepe 1925 F.C.': rc('shield', 'split_v', 'none', '#FFD100', '#E30613', RC_W),
  'Konya 1922 F.C.': rc('round', 'solid', 'eagle', '#007A3D', RC_W, RC_W, { ring: true, ec: RC_W }),
  'Alanya 1948 F.C.': rc('shield', 'split_v', 'none', '#F37021', '#00843D', RC_W),
  'Kasımpaşa 1921 F.C.': rc('ellipse', 'solid', 'anchor', '#1B365D', RC_W, RC_W, { ring: true, ec: RC_W }),
  'Rize 1953 F.C.': rc('shield', 'split_v', 'none', '#007A3D', '#0077C8', RC_W),
  'Gaziantep 1988': rc('shield', 'stripes_v', 'none', '#C8102E', RC_K, RC_W),
  'Amed 1990 F.C.': rc('round', 'split_v', 'none', '#007A3D', '#D52B1E', RC_W, { ring: true }),
  'Eyüp 1919 F.C.': rc('shield', 'solid', 'none', '#5C2D91', '#FDB913', '#FDB913', { band: '#FDB913', ring: true }),
  'Kocaeli Körfez F.C.': rc('round', 'stripes_v', 'none', '#007A3D', RC_K, RC_W, { ring: true }),
  'Ankara Gençler 1923': rc('shield', 'split_v', 'none', '#C8102E', RC_K, RC_W),
  'Dadaşlar 1968 F.C.': rc('shield', 'solid', 'tower', '#005EB8', RC_W, RC_W, { ring: true, ec: RC_W }),
  'Çorum Hitit 1967': rc('round', 'split_v', 'none', '#C8102E', RC_K, '#FACC15', { ring: true }),

  // ===== TÜRKİYE 1. LİG =====
  'Bursa 1963 SC': rc('shield', 'stripes_v', 'none', '#00843D', RC_W, RC_W),
  'Kayseri 1966 FC': rc('shield', 'stripes_v', 'none', '#FFCD00', '#C8102E', RC_W),
  'Batman 1969 SC': rc('round', 'split_v', 'none', '#C8102E', RC_W, RC_K, { ring: true }),
  'Iğdır 2016 FK': rc('shield', 'split_v', 'none', '#004B93', RC_W, '#E30613'),
  'Bodrum 1931 SC': rc('round', 'split_v', 'none', '#007A3D', RC_W, RC_K, { ring: true }),
  'Keçiören 1945 SC': rc('shield', 'split_v', 'none', '#5C2D91', RC_W, RC_W),
  'Mardin 1969 SC': rc('shield', 'split_v', 'none', '#E30613', '#FACC15', RC_W),
  'Esenler 1959 SC': rc('round', 'split_v', 'none', '#00843D', '#E30613', RC_W, { ring: true }),
  'Antalya 1966 FC': rc('round', 'stripes_v', 'none', '#E30613', RC_W, RC_W, { ring: true }),
  'Muğla 1967 SC': rc('shield', 'split_v', 'none', '#00843D', RC_W, RC_W),
  'Karagümrük 1926 SC': rc('shield', 'stripes_v', 'none', '#E30613', RC_K, RC_W),
  'Sarıyer 1940 FC': rc('shield', 'split_v', 'none', '#002D72', RC_W, RC_W),
  'Ümraniye 1938 SC': rc('round', 'split_v', 'none', '#E30613', RC_W, RC_W, { ring: true }),
  'Manisa 1965 FC': rc('shield', 'stripes_v', 'none', RC_K, RC_W, RC_K),
  'Bandırma 1965 SC': rc('shield', 'split_v', 'anchor', '#E30613', '#002D72', RC_W, { ec: RC_W }),
  'Vanspor 1982 FC': rc('round', 'split_v', 'none', '#E30613', RC_K, RC_W, { ring: true }),
  'Pendik 1950 FC': rc('shield', 'split_v', 'none', RC_W, '#8B1E41', '#8B1E41'),
  'Sivas 1967 SC': rc('heater', 'stripes_v', 'none', '#E30613', RC_W, RC_W),
  'Bolu 1965 SC': rc('round', 'split_v', 'none', '#E30613', RC_W, RC_W, { ring: true }),
  'İstanbul 1926 FC': rc('shield', 'stripes_v', 'none', '#FACC15', RC_K, RC_K),

  // ===== İSKOÇYA =====
  'Celtic Bhoys FC': rc('round', 'hoops', 'clover', '#018749', RC_W, RC_G, { ring: true, ec: '#018749' }),
  'Rangers Gers FC': rc('round', 'solid', 'none', '#1B458F', RC_W, '#E30613', { ring: true, top: 'stars3' }),
  'Hearts Jambos FC': rc('heater', 'solid', 'none', '#7A1C3A', RC_W, RC_G, { ring: true, top: 'star' }),
  'Aberdeen Dons FC': rc('round', 'solid', 'tower', '#C8102E', RC_W, RC_W, { ring: true, ec: RC_W }),
  'Hibernian Hibees FC': rc('shield', 'solid', 'tower', '#005C2E', RC_W, RC_G, { ec: RC_W }),
  'Dundee United Terrors FC': rc('round', 'solid', 'none', '#F37021', RC_K, RC_K, { ring: true }),
  'Motherwell Well FC': rc('shield', 'band_mid', 'none', '#F5A12D', '#7A1C3A', RC_W),
  'Kilmarnock Killie FC': rc('shield', 'stripes_v', 'none', '#004B93', RC_W, RC_W),
  'St. Mirren Buddies FC': rc('shield', 'stripes_v', 'none', RC_K, RC_W, '#E30613'),
  'Dundee Dark Blues FC': rc('shield', 'solid', 'none', '#002D72', RC_W, RC_W, { ring: true }),
  'St. Johnstone Saints FC': rc('round', 'solid', 'none', '#004B93', RC_W, RC_W, { ring: true }),
  'Falkirk Bairns FC': rc('shield', 'solid', 'none', '#002D72', RC_W, '#E30613', { band: RC_W }),

  // ===== İSVİÇRE =====
  'Bern Young Boys SC': rc('round', 'solid', 'none', '#FFCC00', RC_K, RC_K, { ring: true }),
  'Basel Rhine FC': rc('shield', 'split_v', 'none', '#E30613', '#004A99', RC_G),
  'Zurich Limmat SC': rc('heater', 'diag', 'none', RC_W, '#004A99', '#004A99'),
  'Geneva Rhone FC': rc('shield', 'solid', 'eagle', '#8B1E41', RC_W, RC_W, { ec: RC_G }),
  'Lugano Ceresio SC': rc('round', 'solid', 'none', RC_K, RC_W, RC_W, { ring: true }),
  'St. Gallen Espen FC': rc('shield', 'solid', 'none', '#00853E', RC_W, RC_W, { band: RC_W }),
  'Sion Valais FC': rc('shield', 'split_v', 'none', RC_W, '#E30613', '#E30613', { top: 'stars3', ec: RC_G }),
  'Lucerne Vierwaldstätter FC': rc('heater', 'split_h', 'none', '#004A99', RC_W, RC_W),
  'Winterthur Eulach SC': rc('shield', 'solid', 'none', '#E30613', RC_W, RC_W, { band: RC_W }),
  'Lausanne Lake FC': rc('round', 'split_h', 'none', RC_W, '#004A99', '#004A99', { ring: true }),
  'Yverdon Jura FC': rc('shield', 'split_h', 'none', '#00853E', RC_W, RC_W),
  'Thunersee United': rc('shield', 'solid', 'star', '#E30613', RC_W, RC_W, { ec: RC_G }),

  // ===== HIRVATİSTAN =====
  'Zagreb Modri FC': rc('round', 'solid', 'none', '#004A99', RC_W, RC_G, { ring: true }),
  'Split Bili FC': rc('round', 'checker', 'none', '#E30613', RC_W, '#004A99', { ring: true }),
  'Kvarner Bijeli SC': rc('shield', 'solid', 'none', RC_W, '#004A99', '#004A99', { band: '#004A99' }),
  'Drava Bijelo-Plavi': rc('shield', 'split_v', 'none', RC_W, '#004A99', '#004A99'),
  'Kajzerica Lokosi': rc('round', 'solid', 'none', '#004A99', RC_W, '#E30613', { ring: true }),
  'Varaždin Krojači FC': rc('shield', 'split_h', 'none', '#004A99', RC_W, RC_W),
  'Koprivnica Farmaceuti': rc('shield', 'checker', 'none', '#7A1C3A', RC_W, '#7A1C3A'),
  'Turopolje Crveno-Plavi': rc('shield', 'split_v', 'none', '#E30613', '#004A99', RC_W),
  'Pula Zeleno-Žuti': rc('round', 'split_v', 'none', '#00853E', '#FACC15', RC_W, { ring: true }),
  'Rudeš Plavo-Bijeli': rc('shield', 'stripes_v', 'none', '#004A99', RC_W, RC_W),

  // ===== NORVEÇ =====
  'Bodø Yellow Storm': rc('shield', 'solid', 'none', '#FFDD00', RC_K, RC_K, { ring: true }),
  'Stavanger Vikings FC': rc('shield', 'solid', 'none', '#004B93', RC_W, RC_W, { band: RC_W }),
  'Lillestrøm Canaries FC': rc('round', 'solid', 'none', '#FFDD00', RC_K, RC_K, { ring: true }),
  'Trondheim Trolls FC': rc('round', 'solid', 'none', RC_W, RC_K, RC_K, { ring: true }),
  'Molde Blue Waves': rc('shield', 'solid', 'wave', '#004B93', RC_W, RC_W, { ec: RC_W }),
  'Tromsø Polar Reds': rc('shield', 'split_v', 'none', '#E30613', RC_W, RC_W),
  'Bergen Red Lions': rc('round', 'solid', 'none', '#E30613', RC_W, RC_W, { ring: true }),
  'Oslo Vålerenga Blues': rc('shield', 'solid', 'none', '#002D72', '#E30613', RC_W, { band: '#E30613' }),
  'Sarpsborg 08 United': rc('round', 'solid', 'none', '#004B93', RC_W, RC_W, { ring: true }),
  'Oslo KFUM Reds': rc('shield', 'solid', 'none', '#E30613', RC_W, RC_W, { ring: true }),
  'Hamar Green Lions': rc('shield', 'solid', 'none', '#00853E', RC_W, RC_W, { ring: true }),
  'Fredrikstad Royals FC': rc('shield', 'solid', 'none', RC_W, '#E30613', '#E30613', { band: '#E30613', top: 'crown' }),
  'Sandefjord Mariners': rc('round', 'solid', 'anchor', '#004B93', RC_W, RC_W, { ring: true, ec: RC_W }),
  'Kristiansund Owls': rc('shield', 'solid', 'none', '#004B93', RC_W, RC_W, { ring: true }),
  'Aalesund Sun-Blues': rc('shield', 'split_h', 'none', '#FACC15', '#004B93', RC_W),
  'Kristiansand Start FC': rc('round', 'solid', 'none', '#FACC15', RC_K, RC_K, { ring: true }),

  // ===== DANİMARKA =====
  'Copenhagen Lions FC': rc('round', 'solid', 'none', RC_W, '#004A99', '#004A99', { ring: true, top: 'crown' }),
  'Midtjylland Wolves FC': rc('shield', 'split_v', 'none', RC_K, '#E30613', RC_W),
  'Brøndby Yellow-Blues': rc('round', 'solid', 'none', '#FACC15', '#004B93', '#004B93', { ring: true }),
  'Aarhus White Lions': rc('shield', 'solid', 'none', RC_W, '#004B93', '#004B93', { band: '#004B93' }),
  'Nordsjælland Tigers': rc('round', 'split_v', 'none', '#E30613', '#FACC15', RC_K, { ring: true }),
  'Viborg Green Army': rc('shield', 'solid', 'none', '#00853E', RC_W, RC_W, { ring: true }),
  'Randers Horses FC': rc('shield', 'solid', 'none', '#004B93', RC_W, RC_W, { band: RC_W }),
  'Silkeborg Lake Reds': rc('round', 'solid', 'wave', '#E30613', RC_W, RC_W, { ring: true, ec: RC_W }),
  'Odense Strikers FC': rc('shield', 'stripes_v', 'none', '#004B93', RC_W, RC_W),
  'Haderslev Sky-Blues': rc('round', 'solid', 'none', '#7AB4E0', RC_W, RC_W, { ring: true }),
  'Lyngby Royal Blues': rc('shield', 'solid', 'none', '#004B93', RC_W, RC_W, { top: 'crown' }),
  'Horsens Yellows FC': rc('shield', 'split_h', 'none', '#FACC15', RC_K, RC_K),

  // ===== AVUSTURYA =====
  'Salzburg Alps FC': rc('round', 'solid', 'bull', RC_W, '#E30613', '#001F47', { ring: true, ec: '#E30613' }),
  'Graz Blackies SC': rc('round', 'split_v', 'none', RC_K, RC_W, RC_W, { ring: true }),
  'Vienna Rapidia SC': rc('round', 'split_h', 'none', '#00853E', RC_W, RC_W, { ring: true }),
  'Vienna Austriana FC': rc('round', 'solid', 'none', '#5E278A', RC_W, RC_W, { ring: true, top: 'star' }),
  'Linz Athletes FC': rc('shield', 'split_v', 'none', RC_K, RC_W, RC_K),
  'Wolfsberg Wolves SC': rc('shield', 'solid', 'none', RC_K, RC_W, RC_W, { band: RC_W }),
  'Hartberg Eagles FC': rc('shield', 'solid', 'eagle', '#004B93', RC_W, RC_W, { ec: RC_W }),
  'Wattens Tyrolians': rc('shield', 'split_h', 'none', '#00853E', RC_W, RC_W),
  'Linz Danube SC': rc('round', 'split_h', 'wave', '#004B93', RC_W, RC_W, { ring: true, ec: RC_W }),
  'Graz Devils SC': rc('shield', 'solid', 'none', '#E30613', RC_W, RC_W, { ring: true }),
  'Mödling Admirals': rc('shield', 'solid', 'anchor', RC_K, RC_W, RC_W, { ec: RC_W }),
  'Lustenau Rhine SC': rc('round', 'solid', 'none', '#00853E', RC_W, RC_W, { ring: true }),

  // ===== İSVEÇ =====
  'Malmö Diadem FC': rc('shield', 'solid', 'none', '#6CABDD', RC_W, RC_W, { top: 'crown', ring: true }),
  'Stockholm Gnaget FC': rc('round', 'solid', 'none', RC_K, '#FACC15', '#FACC15', { ring: true, top: 'crown' }),
  'Djurgården Iron Stoves': rc('shield', 'stripes_v', 'star', '#7AB4E0', '#002D72', '#E30613', { ec: '#FACC15' }),
  'Hammarby Bajen FC': rc('round', 'split_v', 'none', '#00853E', RC_W, RC_W, { ring: true }),
  'Gothenburg Angels FC': rc('shield', 'stripes_v', 'none', '#004B93', RC_W, RC_W),
  'Gothenburg Hacken SC': rc('round', 'solid', 'none', '#FACC15', RC_K, RC_K, { ring: true }),
  'Borg Elfs FC': rc('shield', 'solid', 'none', '#FACC15', RC_K, RC_K, { band: RC_K }),
  'Uppsala Siriuns FC': rc('shield', 'split_v', 'star', '#004B93', RC_K, RC_W, { ec: RC_W }),
  'Norrköping Pekings FC': rc('shield', 'solid', 'none', RC_W, '#004B93', '#004B93', { band: '#004B93' }),
  'Halmstad Bollklubben': rc('round', 'solid', 'none', '#004B93', RC_W, RC_W, { ring: true }),
  'Mjällby Islanders FC': rc('shield', 'split_h', 'none', '#FACC15', RC_K, RC_K),
  'Västerås VSK FC': rc('round', 'split_v', 'none', '#00853E', RC_K, RC_W, { ring: true }),
  'Örgryte Society FC': rc('shield', 'split_v', 'none', '#E30613', '#004B93', RC_W),
  'Helsingborg Sound FC': rc('shield', 'split_h', 'none', '#E30613', '#004B93', RC_W),
  'Landskrona Sound FC': rc('shield', 'solid', 'none', '#004B93', RC_W, RC_W, { band: RC_W }),
  'Sundsvall Giffarna': rc('round', 'split_v', 'none', '#004B93', RC_W, RC_W, { ring: true }),

  // ===== RUSYA =====
  'St. Petersburg Zenitians': rc('round', 'solid', 'none', '#009FE3', RC_W, '#003C82', { ring: true }),
  'Moskva Dynamo Icons': rc('round', 'solid', 'none', '#004B93', RC_W, RC_W, { ring: true }),
  'Moskva Myaso SC': rc('diamond', 'split_h', 'none', '#E30613', RC_W, RC_W, { ring: true }),
  'Krasnodar Bulls FC': rc('round', 'split_h', 'bull', RC_K, '#00853E', RC_W, { ring: true, ec: RC_W }),
  'Moskva Konniki SC': rc('shield', 'split_v', 'star', '#E30613', '#004B93', RC_W, { ec: RC_W }),
  'Kazan Ruby Stones': rc('diamond', 'solid', 'none', '#8B1E41', '#00853E', '#00853E', { ring: true }),
  'Kaliningrad Baltics SC': rc('shield', 'solid', 'anchor', '#004B93', RC_W, RC_W, { ec: RC_W }),
  'Rostov Selmash Don': rc('round', 'split_h', 'none', '#FACC15', '#004B93', RC_W, { ring: true }),
  'Samara Krylya FC': rc('shield', 'solid', 'eagle', '#004B93', RC_W, RC_W, { ec: RC_W }),
  'Orenburg Gasmen FC': rc('round', 'solid', 'none', '#004B93', RC_W, RC_W, { ring: true }),
  'Moskva Parovozy SC': rc('round', 'solid', 'none', '#E30613', '#00853E', '#00853E', { ring: true }),
  'Grozny Wolves SC': rc('shield', 'solid', 'none', RC_W, '#00853E', '#00853E', { band: '#00853E' }),
  'Makhachkala Caspian FC': rc('shield', 'solid', 'wave', '#004B93', RC_W, RC_W, { ec: RC_W }),
  'Moskva Rodina SC': rc('round', 'solid', 'none', '#00853E', RC_W, RC_W, { ring: true }),
  'Tolyatti Volga Eagles': rc('shield', 'solid', 'eagle', '#E30613', RC_K, RC_K, { ec: RC_K }),
  'Voronej Fakel FC': rc('shield', 'split_v', 'none', '#00853E', RC_W, RC_W),

  // ===== UKRAYNA =====
  'Donetsk Miners FC': rc('ellipse', 'split_h', 'none', '#F36F21', RC_K, RC_W, { ring: true }),
  'Kyiv Dynamo FC': rc('diamond', 'solid', 'none', RC_W, '#004A99', '#004A99', { ring: true }),
  'Odesa Sailors FC': rc('shield', 'solid', 'anchor', RC_K, RC_W, RC_W, { ec: RC_W }),
  'Luhansk Dawn FC': rc('round', 'split_h', 'none', RC_K, RC_W, RC_W, { ring: true }),
  'Kharkiv Metalist 1925': rc('shield', 'split_v', 'none', '#FACC15', '#004B93', RC_W),
  'Kryvyi Rih Kryvbas FC': rc('round', 'solid', 'none', '#E30613', RC_W, RC_W, { ring: true }),
  'Zhytomyr Polissia FC': rc('shield', 'split_v', 'none', '#FACC15', '#00853E', RC_W),
  'Lviv Carpathians FC': rc('shield', 'split_v', 'none', '#00853E', RC_W, RC_W, { top: 'star' }),
  'Kyiv Obolon Brewers': rc('round', 'split_h', 'none', '#004B93', RC_W, RC_W, { ring: true }),
  'Kovalivka Kolos FC': rc('shield', 'split_h', 'none', '#FACC15', '#00853E', '#00853E'),
  'Cherkasy LNZ FC': rc('round', 'solid', 'none', '#00853E', RC_W, RC_W, { ring: true }),
  'Rivne Veres FC': rc('shield', 'split_v', 'none', '#00853E', RC_W, RC_W),
  'Kyiv Leftbank FC': rc('round', 'split_v', 'none', '#FACC15', '#004B93', RC_W, { ring: true }),
  'Dunaivtsi Epitsentr SC': rc('shield', 'solid', 'none', '#F37021', RC_W, RC_W, { band: RC_W }),
  'Kudrivka Villagers FC': rc('shield', 'split_h', 'none', '#00853E', RC_W, RC_W),
  'Chernivtsi Bukovyna SC': rc('round', 'split_v', 'none', RC_K, '#FACC15', '#FACC15', { ring: true }),

  // ===== POLONYA =====
  'Poznań Railwaymen SC': rc('round', 'solid', 'none', '#004B93', RC_W, RC_W, { ring: true }),
  'Zabrze Coalminers SC': rc('round', 'tri_v', 'none', RC_W, '#004B93', '#E30613', { ring: true }),
  'Warsaw Legionaries FC': rc('shield', 'tri_h', 'none', RC_W, '#00853E', RC_K),
  'Gliwice Piastunki SC': rc('shield', 'split_v', 'none', '#004B93', '#E30613', RC_W),
  'Szczecin Portowcy FC': rc('shield', 'split_v', 'anchor', '#004B93', '#8B1E41', RC_G, { ec: RC_G }),
  'Kraków White Stars FC': rc('round', 'solid', 'star', RC_W, '#E30613', '#E30613', { ring: true, ec: '#E30613' }),
  'Lubin Miedziowi SC': rc('shield', 'tri_v', 'none', '#F37021', RC_W, '#00853E'),
  'Katowice Gieksa SC': rc('round', 'tri_v', 'none', '#FACC15', '#00853E', RC_K, { ring: true }),
  'Białystok Jaga FC': rc('shield', 'split_v', 'none', '#FACC15', '#E30613', RC_W),
  'Lublin Motorowcy FC': rc('round', 'split_h', 'none', '#FACC15', '#004B93', RC_W, { ring: true }),
  'Kielce Scyzory SC': rc('shield', 'split_v', 'none', '#FACC15', '#E30613', RC_W),
  'Łódź Widzewiacy FC': rc('round', 'solid', 'none', '#E30613', RC_W, RC_W, { ring: true }),
  'Kraków Pasy SC': rc('shield', 'stripes_v', 'none', '#E30613', RC_W, '#004B93', { ring: true }),
  'Częstochowa Steelmen FC': rc('round', 'split_v', 'none', '#E30613', '#004B93', RC_W, { ring: true }),
  'Płock Nafciarze SC': rc('shield', 'tri_h', 'none', '#004B93', RC_W, '#FACC15'),
  'Radom Warchoły FC': rc('shield', 'split_v', 'none', '#00853E', RC_W, '#E30613'),
  'Wrocław Trójkolorowi SC': rc('shield', 'tri_v', 'none', '#00853E', RC_W, '#E30613'),
  'Kraków Wieczystemi FC': rc('shield', 'solid', 'none', '#FACC15', '#E30613', '#E30613', { band: '#E30613' }),

  // ===== YUNANİSTAN =====
  'Panathinaikos Trifilli FC': rc('round', 'solid', 'clover', '#007A3D', RC_W, RC_W, { ring: true, ec: RC_W }),
  'Olympiacos Thrylos FC': rc('round', 'solid', 'none', '#D91E2A', RC_W, RC_W, { ring: true, top: 'crown' }),
  'AEK Enosi FC': rc('shield', 'solid', 'eagle', '#FACC15', RC_K, RC_K, { ec: RC_K }),
  'PAOK Dikefalos FC': rc('shield', 'stripes_v', 'eagle', RC_K, RC_W, RC_K, { band: RC_W, ec: RC_K }),
  'Aris God FC': rc('round', 'solid', 'none', '#FACC15', RC_K, RC_K, { ring: true }),
  'OFI Omilos FC': rc('shield', 'split_v', 'none', RC_K, RC_W, RC_W),
  'Kifisia Northern FC': rc('round', 'split_v', 'none', '#004B93', RC_W, RC_W, { ring: true }),
  'Iraklis Gireos FC': rc('shield', 'split_v', 'none', RC_W, '#004B93', '#004B93'),
  'Kalamata Mavri Thyella FC': rc('shield', 'solid', 'none', RC_K, RC_W, RC_W, { band: RC_W }),
  'Panetolikos Titormos FC': rc('shield', 'split_v', 'none', '#FACC15', '#004B93', RC_W),
  'Asteras Arkades FC': rc('round', 'solid', 'star', '#FACC15', RC_K, RC_K, { ring: true, ec: RC_K }),
  'Atromitos Shepherd FC': rc('shield', 'split_v', 'none', '#004B93', RC_W, RC_W),
  'Levadiakos Parnassos FC': rc('shield', 'split_h', 'none', '#00853E', RC_W, RC_W),
  'Volos Magnesia FC': rc('round', 'split_v', 'none', '#E30613', '#004B93', RC_W, { ring: true }),

  // ===== SIRBİSTAN =====
  'Red Star Delije FC': rc('shield', 'stripes_v', 'star', '#E30613', RC_W, RC_G, { band: RC_W, ec: RC_G }),
  'Partizan Grobari FC': rc('shield', 'stripes_v', 'none', RC_K, RC_W, RC_G, { top: 'star' }),
  'Vojvodina Lale FC': rc('shield', 'split_v', 'none', '#E30613', RC_W, '#004B93'),
  'Čukarički Brđani SC': rc('shield', 'split_h', 'none', RC_K, RC_W, RC_W),
  'Radnički Đavoli FC': rc('round', 'solid', 'none', '#E30613', RC_W, RC_W, { ring: true }),
  'OFK Romantičari FC': rc('shield', 'split_v', 'none', '#004B93', RC_W, RC_W),
  'Novi Pazar Plavi FC': rc('round', 'solid', 'none', '#004B93', RC_W, RC_W, { ring: true }),
  'Mladost Plavi SC': rc('shield', 'solid', 'none', '#004B93', RC_W, RC_W, { band: RC_W }),
  'Radnički Real FC': rc('shield', 'split_v', 'none', '#E30613', RC_W, RC_W),
  'Železničar Railwaymen SC': rc('round', 'split_h', 'none', '#004B93', RC_W, RC_W, { ring: true }),
  'IMT Traktoristi FC': rc('shield', 'solid', 'none', '#004B93', RC_W, RC_W, { ring: true }),
  'Radnik Radnici SC': rc('shield', 'split_v', 'none', '#E30613', RC_K, RC_W),
  'Mačva Provincijalci FC': rc('round', 'split_v', 'none', '#00853E', RC_W, RC_W, { ring: true }),
  'Zemun Taurunum FC': rc('shield', 'split_h', 'none', '#E30613', '#004B93', RC_W),

  // ===== ÇEKYA =====
  'Slavia Sešívaní': rc('round', 'solid', 'star', RC_W, '#E30613', '#E30613', { ring: true, ec: '#E30613' }),
  'Sparta Rudí': rc('shield', 'solid', 'none', '#8E1F2F', '#FACC15', '#1E3A8A', { band: '#FACC15', ring: true }),
  'Viktoria Plzeňáci': rc('shield', 'split_v', 'none', '#E30613', '#004B93', RC_W),
  'Baník Chachar': rc('shield', 'solid', 'none', '#004B93', RC_W, RC_W, { band: RC_W }),
  'Bohemians Klokani': rc('round', 'solid', 'none', '#00853E', RC_W, RC_W, { ring: true }),
  'Slovan Modrobílí': rc('shield', 'split_v', 'none', '#004B93', RC_W, RC_W),
  'Sigma Hanáci': rc('round', 'split_h', 'none', '#004B93', RC_W, RC_W, { ring: true }),
  'Jablonec Stromovci': rc('shield', 'split_h', 'none', '#00853E', RC_K, RC_W),
  'Teplice Skláři': rc('shield', 'split_v', 'none', '#FACC15', '#004B93', RC_W),
  'Slovácko Modrobílí': rc('round', 'split_v', 'none', '#004B93', RC_W, RC_W, { ring: true }),
  'Hradec Votroci': rc('shield', 'split_v', 'none', RC_K, '#FACC15', RC_W),
  'Mladá Boleslav Bruslaři': rc('round', 'solid', 'none', '#004B93', RC_W, RC_W, { ring: true }),
  'Pardubice Perníkáři': rc('shield', 'split_h', 'none', RC_W, '#E30613', '#E30613'),
  'Zlín Ševci': rc('shield', 'split_v', 'none', '#FACC15', '#004B93', RC_W),
  'Zbrojovka Brněnští': rc('round', 'tri_v', 'none', '#E30613', RC_W, '#004B93', { ring: true }),
  'Artis Morava': rc('shield', 'solid', 'none', '#004B93', RC_W, RC_W, { ring: true }),

  // ===== ROMANYA =====
  'FCSB Roș-Albaștri FC': rc('shield', 'split_v', 'none', '#0038A8', '#CE1126', '#FCD116', { top: 'star' }),
  'Dinamo Câinii FC': rc('round', 'solid', 'none', '#E30613', RC_W, RC_W, { ring: true }),
  'Rapid Giuleșteni SC': rc('round', 'split_v', 'none', '#8B1E41', RC_W, RC_W, { ring: true }),
  'Universitatea Știința FC': rc('shield', 'solid', 'none', '#7AB4E0', RC_W, RC_W, { ring: true }),
  'CFR Feroviarii SC': rc('round', 'split_h', 'none', '#8B1E41', RC_W, RC_W, { ring: true }),
  'Cluj Șepcile Roșii FC': rc('shield', 'split_v', 'none', RC_K, RC_W, RC_W),
  'Farul Marinarii FC': rc('round', 'solid', 'anchor', '#004B93', RC_W, RC_W, { ring: true, ec: RC_W }),
  'Petrolul Lupii SC': rc('shield', 'split_v', 'none', '#FACC15', '#004B93', RC_W),
  'UTA Bătrâna Doamnă FC': rc('shield', 'solid', 'none', '#E30613', RC_W, RC_W, { band: RC_W }),
  'Oțelul Oțelarii SC': rc('round', 'split_v', 'none', '#7A1C3A', RC_W, RC_W, { ring: true }),
  'Botoșani Nordiștii FC': rc('shield', 'split_v', 'none', '#E30613', RC_W, RC_W),
  'Argeș Alb-Violeții SC': rc('shield', 'split_v', 'none', RC_W, '#5E278A', '#5E278A'),
  'Corvinul Corbii FC': rc('shield', 'split_v', 'eagle', '#004B93', RC_W, RC_W, { ec: RC_K }),
  'Sepsi Secuii SC': rc('round', 'solid', 'none', '#E30613', RC_W, RC_W, { ring: true }),
  'Voluntari Ilfovenii FC': rc('shield', 'split_h', 'none', '#FACC15', '#004B93', RC_W),
  'Csíkszereda Ciucanii FC': rc('shield', 'split_v', 'none', '#E30613', RC_W, '#00853E'),
};

// Alt lig "yer tutucu" takım adlarında geçen Türkçe renk kelimelerinden otomatik arma üretimi (ör. 'Huesca Bordo Mavi')
const RC_COLOR_WORDS: Record<string, string> = {
  'kırmızı': '#E30613', 'beyaz': '#FFFFFF', 'siyah': '#141416', 'mavi': '#005CA9', 'lacivert': '#002D72',
  'sarı': '#FACC15', 'yeşil': '#00853E', 'turuncu': '#F37021', 'mor': '#5E278A', 'bordo': '#8B1E41',
  'altın': '#D4AF37', 'gri': '#94A3B8',
};
const RC_AUTO_LAYOUTS: { shape: RealCrestShape; field: RealCrestField; ring?: boolean }[] = [
  { shape: 'shield', field: 'split_v' },
  { shape: 'round', field: 'split_h', ring: true },
  { shape: 'shield', field: 'stripes_v' },
  { shape: 'round', field: 'solid', ring: true },
  { shape: 'heater', field: 'sash' },
  { shape: 'shield', field: 'band_mid' },
];

function getRealClubCrest(teamName: string): RealCrestSpec | null {
  if (REAL_CLUB_CRESTS[teamName]) return REAL_CLUB_CRESTS[teamName];
  const words = teamName.toLocaleLowerCase('tr-TR').split(/\s+/);
  const cols: string[] = [];
  for (const wd of words) {
    const c = RC_COLOR_WORDS[wd];
    if (c && !cols.includes(c)) cols.push(c);
  }
  if (!cols.length) return null;
  const p = cols[0];
  const sCol = cols[1] || (p === RC_W ? '#002D72' : RC_W);
  const layout = RC_AUTO_LAYOUTS[hashStr(teamName) % RC_AUTO_LAYOUTS.length];
  const trim = sCol;
  return rc(layout.shape, layout.field, 'none', p, sCol, trim, { ring: layout.ring });
}

function rcIsLight(hex: string): boolean {
  const c = hex.replace('#', '').trim();
  if (c.length !== 6) return false;
  const r = parseInt(c.slice(0, 2), 16);
  const g = parseInt(c.slice(2, 4), 16);
  const b = parseInt(c.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62;
}

function rcContrast(bg: string, preferred: string[]): string {
  const bgLight = rcIsLight(bg);
  for (const c of preferred) {
    if (c && c.toUpperCase() !== bg.toUpperCase() && rcIsLight(c) !== bgLight) return c;
  }
  return bgLight ? '#0B1120' : '#FFFFFF';
}

function RealCrestEmblemView({ kind, size, color, bg }: { kind: RealCrestEmblem | RealCrestTop; size: number; color: string; bg: string }) {
  const e = Math.max(6, Math.round(size));
  const bar = Math.max(1.5, Math.round(e * 0.22));
  if (kind === 'none') return null;

  if (kind === 'star') {
    return <Text style={{ color, fontSize: Math.round(e * 1.05), lineHeight: Math.round(e * 1.15), fontWeight: '900', textAlign: 'center' }}>★</Text>;
  }
  if (kind === 'stars3') {
    return (
      <Text style={{ color, fontSize: Math.max(5, Math.round(e * 0.55)), lineHeight: Math.max(6, Math.round(e * 0.65)), fontWeight: '900', letterSpacing: 0.5, textAlign: 'center' }}>
        ★★★
      </Text>
    );
  }
  if (kind === 'ball') {
    const dot = Math.max(2, Math.round(e * 0.34));
    return (
      <View style={{ width: e, height: e, borderRadius: e, backgroundColor: color, borderWidth: Math.max(1, e * 0.08), borderColor: bg, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: dot, height: dot, borderRadius: dot, backgroundColor: bg }} />
      </View>
    );
  }
  if (kind === 'crown') {
    const cw = Math.round(e * 1.1);
    const tine = Math.max(1.5, Math.round(cw * 0.17));
    return (
      <View style={{ width: cw, height: Math.round(e * 0.72), alignItems: 'center', justifyContent: 'flex-end' }}>
        <View style={{ width: cw, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
          {[0.55, 0.85, 0.55].map((hf, i) => (
            <View key={i} style={{ alignItems: 'center' }}>
              <View style={{ width: Math.max(2, tine * 0.9), height: Math.max(2, tine * 0.9), borderRadius: tine, backgroundColor: color, marginBottom: 0.5 }} />
              <View style={{ width: tine, height: Math.max(2, Math.round(e * 0.4 * hf)), backgroundColor: color }} />
            </View>
          ))}
        </View>
        <View style={{ width: cw, height: Math.max(2, Math.round(e * 0.2)), backgroundColor: color, borderRadius: 1 }} />
      </View>
    );
  }
  if (kind === 'tower') {
    const tw = Math.round(e * 0.78);
    const merlon = Math.max(1.5, Math.round(tw * 0.22));
    return (
      <View style={{ width: tw, height: e, alignItems: 'center' }}>
        <View style={{ width: tw, height: Math.max(2, Math.round(e * 0.2)), flexDirection: 'row', justifyContent: 'space-between' }}>
          <View style={{ width: merlon, backgroundColor: color }} />
          <View style={{ width: merlon, backgroundColor: color }} />
          <View style={{ width: merlon, backgroundColor: color }} />
        </View>
        <View style={{ flex: 1, width: '82%', backgroundColor: color, alignItems: 'center', justifyContent: 'flex-end' }}>
          <View style={{ width: Math.max(2, Math.round(tw * 0.26)), height: Math.max(3, Math.round(e * 0.32)), backgroundColor: bg, borderTopLeftRadius: 9, borderTopRightRadius: 9 }} />
        </View>
      </View>
    );
  }
  if (kind === 'eagle') {
    const wingW = Math.round(e * 0.52);
    const wingH = Math.max(2, Math.round(e * 0.24));
    const head = Math.max(3, Math.round(e * 0.26));
    return (
      <View style={{ width: Math.round(e * 1.3), height: e, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ position: 'absolute', left: 0, top: Math.round(e * 0.22), width: wingW, height: wingH, borderRadius: wingH, backgroundColor: color, transform: [{ rotate: '-28deg' }] }} />
        <View style={{ position: 'absolute', right: 0, top: Math.round(e * 0.22), width: wingW, height: wingH, borderRadius: wingH, backgroundColor: color, transform: [{ rotate: '28deg' }] }} />
        <View style={{ alignItems: 'center' }}>
          <View style={{ width: head, height: head, borderRadius: head, backgroundColor: color }} />
          <View style={{ width: Math.max(3, Math.round(e * 0.3)), height: Math.round(e * 0.5), borderBottomLeftRadius: 9, borderBottomRightRadius: 9, backgroundColor: color, marginTop: 0.5 }} />
        </View>
      </View>
    );
  }
  if (kind === 'cross' || kind === 'saltire') {
    return (
      <View style={{ width: e, height: e, alignItems: 'center', justifyContent: 'center', transform: kind === 'saltire' ? [{ rotate: '45deg' }] : undefined }}>
        <View style={{ position: 'absolute', width: bar, height: e, backgroundColor: color, borderRadius: 1 }} />
        <View style={{ position: 'absolute', width: e, height: bar, backgroundColor: color, borderRadius: 1 }} />
      </View>
    );
  }
  if (kind === 'clover') {
    const leaf = Math.max(3, Math.round(e * 0.44));
    return (
      <View style={{ width: e, height: e, alignItems: 'center' }}>
        <View style={{ width: leaf, height: leaf, borderRadius: leaf, backgroundColor: color }} />
        <View style={{ flexDirection: 'row', marginTop: -Math.round(leaf * 0.22) }}>
          <View style={{ width: leaf, height: leaf, borderRadius: leaf, backgroundColor: color, marginRight: -Math.round(leaf * 0.12) }} />
          <View style={{ width: leaf, height: leaf, borderRadius: leaf, backgroundColor: color, marginLeft: -Math.round(leaf * 0.12) }} />
        </View>
        <View style={{ width: Math.max(1.5, Math.round(e * 0.1)), height: Math.max(2, Math.round(e * 0.22)), backgroundColor: color, marginTop: -1 }} />
      </View>
    );
  }
  if (kind === 'anchor') {
    const ring = Math.max(3, Math.round(e * 0.26));
    const stroke = Math.max(1.2, Math.round(e * 0.11));
    return (
      <View style={{ width: e, height: e, alignItems: 'center' }}>
        <View style={{ width: ring, height: ring, borderRadius: ring, borderWidth: stroke, borderColor: color }} />
        <View style={{ width: Math.round(e * 0.62), height: stroke, backgroundColor: color, marginTop: 0.5 }} />
        <View style={{ width: stroke, flex: 1, backgroundColor: color }} />
        <View style={{ position: 'absolute', bottom: 0, width: Math.round(e * 0.86), height: Math.round(e * 0.4), borderWidth: stroke, borderTopWidth: 0, borderColor: color, borderBottomLeftRadius: Math.round(e * 0.43), borderBottomRightRadius: Math.round(e * 0.43) }} />
      </View>
    );
  }
  if (kind === 'bull') {
    const stroke = Math.max(1.5, Math.round(e * 0.13));
    const head = Math.round(e * 0.5);
    return (
      <View style={{ width: e, height: e, alignItems: 'center' }}>
        <View style={{ width: Math.round(e * 0.95), height: Math.round(e * 0.42), borderWidth: stroke, borderBottomWidth: 0, borderColor: color, borderTopLeftRadius: Math.round(e * 0.48), borderTopRightRadius: Math.round(e * 0.48), transform: [{ scaleY: -1 }] }} />
        <View style={{ width: head, height: Math.round(e * 0.55), marginTop: -Math.round(e * 0.06), borderRadius: Math.round(head * 0.45), backgroundColor: color }} />
      </View>
    );
  }
  if (kind === 'fleur') {
    const petalW = Math.max(2, Math.round(e * 0.28));
    return (
      <View style={{ width: e, height: e, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ position: 'absolute', top: 0, width: petalW, height: Math.round(e * 0.72), borderRadius: petalW, backgroundColor: color }} />
        <View style={{ position: 'absolute', top: Math.round(e * 0.18), left: Math.round(e * 0.08), width: petalW, height: Math.round(e * 0.5), borderRadius: petalW, backgroundColor: color, transform: [{ rotate: '-38deg' }] }} />
        <View style={{ position: 'absolute', top: Math.round(e * 0.18), right: Math.round(e * 0.08), width: petalW, height: Math.round(e * 0.5), borderRadius: petalW, backgroundColor: color, transform: [{ rotate: '38deg' }] }} />
        <View style={{ position: 'absolute', top: Math.round(e * 0.6), width: Math.round(e * 0.72), height: Math.max(1.5, Math.round(e * 0.13)), backgroundColor: color, borderRadius: 1 }} />
      </View>
    );
  }
  if (kind === 'wave') {
    const wh = Math.max(1.5, Math.round(e * 0.16));
    return (
      <View style={{ width: e, height: Math.round(e * 0.7), justifyContent: 'space-around', alignItems: 'center' }}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={{ width: Math.round(e * (i === 1 ? 0.95 : 0.75)), height: wh, borderRadius: wh, backgroundColor: color, transform: [{ rotate: i === 1 ? '-6deg' : '6deg' }] }} />
        ))}
      </View>
    );
  }
  return null;
}

function RealClubCrest({ spec, code, w, h }: { spec: RealCrestSpec; code: string; w: number; h: number }) {
  const { shape, field, p, s, t } = spec;
  const emblem = spec.emblem || 'none';
  const top = spec.top || 'none';
  const isDiamond = shape === 'diamond';

  let bw = w;
  let bh = h;
  let radius: any = {};
  if (shape === 'round') {
    bh = w;
    radius = { borderRadius: Math.round(w * 0.5) };
  } else if (shape === 'shield') {
    radius = { borderTopLeftRadius: Math.round(w * 0.14), borderTopRightRadius: Math.round(w * 0.14), borderBottomLeftRadius: Math.round(w * 0.52), borderBottomRightRadius: Math.round(w * 0.52) };
  } else if (shape === 'heater') {
    radius = { borderTopLeftRadius: Math.max(2, Math.round(w * 0.05)), borderTopRightRadius: Math.max(2, Math.round(w * 0.05)), borderBottomLeftRadius: Math.round(w * 0.5), borderBottomRightRadius: Math.round(w * 0.5) };
  } else if (shape === 'ellipse') {
    bw = Math.round(w * 1.08);
    bh = Math.round(h * 0.86);
    radius = { borderRadius: Math.round(bw * 0.5) };
  } else if (shape === 'diamond') {
    bw = Math.round(w * 0.8);
    bh = bw;
    radius = { borderRadius: 5 };
  } else if (shape === 'hex') {
    radius = { borderRadius: Math.round(w * 0.28) };
  } else if (shape === 'square') {
    bh = w;
    radius = { borderRadius: Math.round(w * 0.2) };
  } else if (shape === 'arch') {
    radius = { borderTopLeftRadius: Math.round(w * 0.46), borderTopRightRadius: Math.round(w * 0.46), borderBottomLeftRadius: 8, borderBottomRightRadius: 8 };
  }

  const borderW = spec.ring ? Math.max(3, Math.round(bw * 0.1)) : 2;
  const fill = { position: 'absolute' as const, top: 0, left: 0, right: 0, bottom: 0 };
  const busyField = field !== 'solid';

  const renderField = () => {
    if (field === 'stripes_v' || field === 'hoops') {
      const n = 5;
      return (
        <View style={[fill, { flexDirection: field === 'stripes_v' ? 'row' : 'column' }]}>
          {Array.from({ length: n }).map((_, i) => (
            <View key={i} style={{ flex: 1, backgroundColor: i % 2 === 0 ? p : s }} />
          ))}
        </View>
      );
    }
    if (field === 'split_v' || field === 'split_h') {
      return (
        <View style={[fill, { flexDirection: field === 'split_v' ? 'row' : 'column' }]}>
          <View style={{ flex: 1, backgroundColor: p }} />
          <View style={{ flex: 1, backgroundColor: s }} />
        </View>
      );
    }
    if (field === 'tri_v' || field === 'tri_h') {
      return (
        <View style={[fill, { flexDirection: field === 'tri_v' ? 'row' : 'column' }]}>
          <View style={{ flex: 1, backgroundColor: p }} />
          <View style={{ flex: 1, backgroundColor: s }} />
          <View style={{ flex: 1, backgroundColor: t }} />
        </View>
      );
    }
    if (field === 'quarters' || field === 'checker') {
      const n = field === 'quarters' ? 2 : 4;
      return (
        <View style={[fill, { transform: field === 'checker' && !isDiamond ? [{ rotate: '45deg' }, { scale: 1.45 }] : undefined }]}>
          {Array.from({ length: n }).map((_, r) => (
            <View key={r} style={{ flex: 1, flexDirection: 'row' }}>
              {Array.from({ length: n }).map((__, c) => (
                <View key={c} style={{ flex: 1, backgroundColor: (r + c) % 2 === 0 ? p : s }} />
              ))}
            </View>
          ))}
        </View>
      );
    }
    if (field === 'sash') {
      return (
        <View style={[fill, { alignItems: 'center', justifyContent: 'center' }]}>
          <View style={{ width: bw * 1.8, height: Math.max(5, Math.round(bh * 0.26)), backgroundColor: s, transform: [{ rotate: '-38deg' }] }} />
        </View>
      );
    }
    if (field === 'band_mid') {
      return (
        <View style={[fill, { justifyContent: 'center' }]}>
          <View style={{ height: Math.max(6, Math.round(bh * 0.3)), backgroundColor: s, justifyContent: 'center' }}>
            {t.toUpperCase() !== s.toUpperCase() && t.toUpperCase() !== p.toUpperCase() && (
              <View style={{ height: Math.max(1.5, Math.round(bh * 0.06)), backgroundColor: t }} />
            )}
          </View>
        </View>
      );
    }
    if (field === 'center_stripe') {
      return (
        <View style={[fill, { alignItems: 'center' }]}>
          <View style={{ width: Math.max(5, Math.round(bw * 0.3)), height: '100%', backgroundColor: s }} />
        </View>
      );
    }
    if (field === 'cross') {
      const cb = Math.max(4, Math.round(bw * 0.22));
      return (
        <View style={[fill, { alignItems: 'center', justifyContent: 'center' }]}>
          <View style={{ position: 'absolute', width: cb, height: '100%', backgroundColor: s }} />
          <View style={{ position: 'absolute', height: cb, width: '100%', backgroundColor: s }} />
        </View>
      );
    }
    if (field === 'diag') {
      const innerW = bw - borderW * 2;
      const innerH = bh - borderW * 2;
      const L = (innerW + innerH) / Math.SQRT2;
      return (
        <View style={fill}>
          <View style={{ position: 'absolute', width: L, height: L, left: innerW - L / 2, top: innerH - L / 2, backgroundColor: s, transform: [{ rotate: '45deg' }] }} />
        </View>
      );
    }
    return null;
  };

  // Figür ve yazı boyutları
  const bandH = spec.band ? Math.max(8, Math.round(bh * (shape === 'round' ? 0.32 : 0.3))) : 0;
  const hasEmblem = emblem !== 'none';
  const emSize = Math.round(Math.min(bw, bh) * (hasEmblem && !spec.band ? 0.34 : 0.3));
  const topSize = Math.max(6, Math.round(Math.min(bw, bh) * 0.24));
  const baseFont = code.length >= 4 ? Math.max(6.5, Math.round(w * 0.16)) : Math.max(7.5, Math.round(w * 0.2));
  const codeFont = hasEmblem ? Math.max(6, Math.round(baseFont * 0.82)) : baseFont;

  const mainBg = p;
  const emblemColor = spec.ec || rcContrast(mainBg, [t, s, '#FFFFFF']);
  const topColor = spec.band ? rcContrast(spec.band, [p, t, s]) : spec.ec || rcContrast(mainBg, [t, s]);

  const codeInBand = !!spec.band && top === 'none';
  const usePill = !codeInBand && (busyField || spec.band !== undefined);
  const plainCodeColor = rcContrast(p, [t, s, '#FFFFFF']);

  const codeEl = (onBand: boolean) => {
    if (onBand && spec.band) {
      return (
        <Text numberOfLines={1} style={{ color: rcContrast(spec.band, [p, t, s]), fontSize: Math.max(6, Math.round(codeFont * 0.92)), fontWeight: '900', letterSpacing: 0.4 }}>
          {code}
        </Text>
      );
    }
    if (usePill) {
      const lightPill = rcIsLight(p) && rcIsLight(s);
      return (
        <View style={{ backgroundColor: lightPill ? 'rgba(255,255,255,0.88)' : 'rgba(11,17,32,0.78)', borderWidth: 1, borderColor: t, borderRadius: 4, paddingHorizontal: 3, paddingVertical: 0.5, marginTop: hasEmblem ? 1 : 0 }}>
          <Text numberOfLines={1} style={{ color: lightPill ? '#0B1120' : '#FFFFFF', fontSize: codeFont, fontWeight: '900', letterSpacing: 0.3 }}>
            {code}
          </Text>
        </View>
      );
    }
    return (
      <Text
        numberOfLines={1}
        style={{
          color: plainCodeColor,
          fontSize: codeFont,
          fontWeight: '900',
          letterSpacing: 0.4,
          marginTop: hasEmblem ? 1 : 0,
          textShadowColor: rcIsLight(plainCodeColor) ? 'rgba(11,17,32,0.55)' : 'rgba(255,255,255,0.35)',
          textShadowOffset: { width: 0, height: 1 },
          textShadowRadius: 1.2,
        }}
      >
        {code}
      </Text>
    );
  };

  return (
    <View style={{ width: Math.round(w * 1.15), height: h, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
      <View
        style={{
          width: bw,
          height: bh,
          ...radius,
          backgroundColor: p,
          borderWidth: borderW,
          borderColor: t,
          overflow: 'hidden',
          alignItems: 'center',
          justifyContent: 'center',
          transform: isDiamond ? [{ rotate: '45deg' }] : undefined,
          shadowColor: '#000000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.4,
          shadowRadius: 3,
          elevation: 3,
        }}
      >
        {renderField()}
        {spec.band && (
          <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: bandH, backgroundColor: spec.band, alignItems: 'center', justifyContent: 'center' }}>
            {!isDiamond && (codeInBand ? codeEl(true) : <RealCrestEmblemView kind={top} size={topSize} color={topColor} bg={spec.band} />)}
          </View>
        )}
        <View
          style={{
            ...fill,
            alignItems: 'center',
            justifyContent: 'center',
            paddingTop: spec.band && !isDiamond ? bandH : 0,
            transform: isDiamond ? [{ rotate: '-45deg' }] : undefined,
          }}
        >
          {(!spec.band || isDiamond) && top !== 'none' && (
            <View style={{ marginBottom: 1 }}>
              <RealCrestEmblemView kind={top} size={topSize} color={topColor} bg={p} />
            </View>
          )}
          {hasEmblem && <RealCrestEmblemView kind={emblem} size={emSize} color={emblemColor} bg={p} />}
          {(!codeInBand || isDiamond) && codeEl(false)}
        </View>
      </View>
    </View>
  );
}

function getTeamTheme(teamName: string, leagueId?: string): CrestTheme {
  const realCrest = getRealClubCrest(teamName);
  if (realCrest) return { primary: realCrest.p, secondary: realCrest.s, trim: realCrest.t, styleId: 'c64_real_club_crest' };
  const h = hashStr(teamName);
  const base: CrestTheme = TEAM_THEMES[teamName]
    ? { ...TEAM_THEMES[teamName] }
    : { ...REAL_PALETTE_POOL[h % REAL_PALETTE_POOL.length], styleId: 'c63_world_club_crest' };

  if (leagueId && !TEAM_THEMES[teamName]) {
    const lgObj = LEAGUES.find((l) => l.id === leagueId);
    const leagueTeams = lgObj ? [...lgObj.teams, ...(lgObj.secondDiv || [])] : [];
    const idxInLeague = leagueTeams.findIndex((sd) => sd.name === teamName);
    if (idxInLeague !== -1) {
      const usedStyles = new Set<LogoStyleId>();
      for (let i = 0; i < idxInLeague; i++) {
        const prevName = leagueTeams[i].name;
        const prevPref = TEAM_THEMES[prevName]?.styleId;
        if (prevPref && !usedStyles.has(prevPref)) {
          usedStyles.add(prevPref);
        } else {
          const sIdx = (hashStr(`${leagueId}-${prevName}`) + i) % THIRTY_LOGO_STYLES.length;
          for (let off = 0; off < THIRTY_LOGO_STYLES.length; off++) {
            const cStyle = THIRTY_LOGO_STYLES[(sIdx + off) % THIRTY_LOGO_STYLES.length];
            if (!usedStyles.has(cStyle)) {
              usedStyles.add(cStyle);
              break;
            }
          }
        }
      }
      if (usedStyles.has(base.styleId)) {
        const startPos = (hashStr(`${leagueId}-${teamName}`) + idxInLeague) % THIRTY_LOGO_STYLES.length;
        for (let off = 0; off < THIRTY_LOGO_STYLES.length; off++) {
          const candStyle = THIRTY_LOGO_STYLES[(startPos + off) % THIRTY_LOGO_STYLES.length];
          if (!usedStyles.has(candStyle)) {
            base.styleId = candStyle;
            break;
          }
        }
      }
    }
  }
  return base;
}

function getTeamShortCode(teamName: string): string {
  if (TEAM_SHORT_CODES[teamName]) return TEAM_SHORT_CODES[teamName];
  const cleaned = teamName.replace(/\b(F\.?C\.?|S\.?C\.?|A\.?F\.?C\.?|S\.?K\.?|F\.?K\.?|United|City|Real|Athletic|Sporting|Club)\b/gi, '').trim();
  const words = (cleaned || teamName).split(/\s+/).filter(Boolean);
  if (words.length >= 2) return `${words[0][0]}${words[1][0]}`.toUpperCase();
  return (words[0] || teamName).slice(0, 3).toUpperCase();
}

function TeamShield({ teamName, size = 46, leagueId }: { teamName: string; size?: number; leagueId?: string }) {
  const theme = getTeamTheme(teamName, leagueId);
  const code = getTeamShortCode(teamName);
  const w = Math.max(32, Math.round(size * 1.12));
  const h = Math.round(w * 1.12);

  // DİĞER LİGLER — Gerçek kulüp renk & arma formuna uyarlanmış özel logolar
  if (theme.styleId === 'c64_real_club_crest') {
    const realSpec = getRealClubCrest(teamName);
    if (realSpec) return <RealClubCrest spec={realSpec} code={code} w={w} h={h} />;
  }

  // 1. BLUE MANCHESTER (MCI)
  if (theme.styleId === 'c31_mci_crest') {
    const d = w;
    const ringInset = Math.max(2, Math.round(d * 0.055));
    const ringBorder = Math.max(2, Math.round(d * 0.075));
    const shieldW = Math.round(d * 0.58);
    const shieldH = Math.round(d * 0.64);
    const topBandH = Math.max(11, Math.round(shieldH * 0.42));

    return (
      <View style={{ width: Math.round(w * 1.15), height: h, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <View
          style={{
            width: d,
            height: d,
            borderRadius: Math.round(d * 0.5),
            backgroundColor: '#6CABDD',
            borderWidth: 1.5,
            borderColor: '#1C2C5B',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            shadowColor: '#000000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.4,
            shadowRadius: 3,
            elevation: 3,
          }}
        >
          <View
            style={{
              position: 'absolute',
              top: ringInset,
              bottom: ringInset,
              left: ringInset,
              right: ringInset,
              borderRadius: Math.round(d * 0.5),
              borderWidth: ringBorder,
              borderColor: '#FFFFFF',
            }}
          />

          <View
            style={{
              width: shieldW,
              height: shieldH,
              borderTopLeftRadius: Math.max(3, Math.round(shieldW * 0.14)),
              borderTopRightRadius: Math.max(3, Math.round(shieldW * 0.14)),
              borderBottomLeftRadius: Math.round(shieldW * 0.52),
              borderBottomRightRadius: Math.round(shieldW * 0.52),
              borderWidth: 1.5,
              borderColor: '#FFFFFF',
              overflow: 'hidden',
              backgroundColor: '#1C2C5B',
            }}
          >
            <View
              style={{
                height: topBandH,
                width: '100%',
                backgroundColor: '#F6C915',
                borderBottomWidth: 1,
                borderBottomColor: '#1C2C5B',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text
                numberOfLines={1}
                style={{
                  color: '#FFFFFF',
                  fontSize: Math.max(8, Math.round(d * 0.17)),
                  fontWeight: '900',
                  letterSpacing: 0.4,
                  textShadowColor: 'rgba(11, 17, 32, 0.75)',
                  textShadowOffset: { width: 0, height: 1 },
                  textShadowRadius: 2,
                }}
              >
                {code}
              </Text>
            </View>

            <View style={{ flex: 1, overflow: 'hidden', backgroundColor: '#1C2C5B', alignItems: 'center', justifyContent: 'center' }}>
              <View
                style={{
                  width: shieldW * 2.1,
                  height: shieldH * 1.7,
                  flexDirection: 'row',
                  transform: [{ rotate: '-32deg' }],
                }}
              >
                <View style={{ flex: 1, backgroundColor: '#6CABDD' }} />
                <View style={{ flex: 1, backgroundColor: '#1C2C5B' }} />
                <View style={{ flex: 1, backgroundColor: '#6CABDD' }} />
                <View style={{ flex: 1, backgroundColor: '#1C2C5B' }} />
                <View style={{ flex: 1, backgroundColor: '#6CABDD' }} />
                <View style={{ flex: 1, backgroundColor: '#1C2C5B' }} />
              </View>
            </View>
          </View>
        </View>
      </View>
    );
  }

  // 2. NORTH LONDON GUNNERS (ARS) — Dış çerçeve altın, sağda ve solda daha ince lacivert çizgi, orta kısım kırmızı, altın ARS kırmızı alanın üst kısmına doğru, tam ortada altın top
  if (theme.styleId === 'c32_ars_crest') {
    const goldBorder = Math.max(2.5, Math.round(w * 0.075));
    const navySideW = Math.max(3, Math.round(w * 0.095));
    const ballSz = Math.max(9, Math.round(w * 0.25));
    const outerRadius = {
      borderTopLeftRadius: Math.round(w * 0.16),
      borderTopRightRadius: Math.round(w * 0.16),
      borderBottomLeftRadius: Math.round(w * 0.54),
      borderBottomRightRadius: Math.round(w * 0.54),
    };
    const innerRadius = {
      borderTopLeftRadius: Math.max(2, Math.round(w * 0.11)),
      borderTopRightRadius: Math.max(2, Math.round(w * 0.11)),
      borderBottomLeftRadius: Math.round(w * 0.48),
      borderBottomRightRadius: Math.round(w * 0.48),
    };

    return (
      <View style={{ width: Math.round(w * 1.15), height: h, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <View
          style={{
            width: w,
            height: h,
            ...outerRadius,
            backgroundColor: '#D4AF37',
            padding: goldBorder,
            overflow: 'hidden',
            shadowColor: '#000000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.4,
            shadowRadius: 3,
            elevation: 3,
          }}
        >
          <View
            style={{
              flex: 1,
              ...innerRadius,
              flexDirection: 'row',
              overflow: 'hidden',
              backgroundColor: '#EF0107',
            }}
          >
            <View style={{ width: navySideW, height: '100%', backgroundColor: '#063672' }} />
            <View
              style={{
                flex: 1,
                backgroundColor: '#EF0107',
                alignItems: 'center',
                justifyContent: 'flex-start',
                paddingTop: Math.max(2, Math.round(h * 0.06)),
              }}
            >
              <Text
                numberOfLines={1}
                style={{
                  color: '#FACC15',
                  fontSize: Math.max(8, Math.round(w * 0.195)),
                  fontWeight: '900',
                  letterSpacing: 0.4,
                  textShadowColor: 'rgba(11, 17, 32, 0.75)',
                  textShadowOffset: { width: 0, height: 1 },
                  textShadowRadius: 1.5,
                }}
              >
                {code}
              </Text>
              <View
                style={{
                  position: 'absolute',
                  top: Math.round(h * 0.44),
                  width: ballSz,
                  height: ballSz,
                  borderRadius: Math.round(ballSz * 0.5),
                  backgroundColor: '#FACC15',
                  borderWidth: 1.3,
                  borderColor: '#063672',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <View style={{ width: Math.max(3, Math.round(ballSz * 0.36)), height: Math.max(3, Math.round(ballSz * 0.36)), borderRadius: 999, backgroundColor: '#063672' }} />
              </View>
            </View>
            <View style={{ width: navySideW, height: '100%', backgroundColor: '#063672' }} />
          </View>
        </View>
      </View>
    );
  }

  // BLACK & WHITE CASTLE (NEW) — Dışı altın çerçeveli, 5 parçalı siyah-beyaz-siyah-beyaz-siyah, 1/3 kısımda beyaz=N, siyah=E, beyaz=W (mavi)
  if (theme.styleId === 'c62_new_crest') {
    const letters = (code || 'NEW').slice(0, 3).split('');
    const bandTop = Math.max(2, Math.round(h * 0.14));
    const bandH = Math.max(12, Math.round(h * 0.32));
    const shapeRadius = {
      borderTopLeftRadius: Math.round(w * 0.14),
      borderTopRightRadius: Math.round(w * 0.14),
      borderBottomLeftRadius: Math.round(w * 0.52),
      borderBottomRightRadius: Math.round(w * 0.52),
    };
    const innerRadius = {
      borderTopLeftRadius: Math.max(2, Math.round(w * 0.1)),
      borderTopRightRadius: Math.max(2, Math.round(w * 0.1)),
      borderBottomLeftRadius: Math.round(w * 0.47),
      borderBottomRightRadius: Math.round(w * 0.47),
    };
    return (
      <View style={{ width: Math.round(w * 1.15), height: h, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <View
          style={{
            width: w,
            height: h,
            ...shapeRadius,
            backgroundColor: '#D4AF37',
            padding: Math.max(2.5, Math.round(w * 0.075)),
            overflow: 'hidden',
            shadowColor: '#000000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.4,
            shadowRadius: 3,
            elevation: 3,
          }}
        >
          <View style={{ flex: 1, ...innerRadius, overflow: 'hidden', flexDirection: 'row' }}>
            <View style={{ flex: 0.85, backgroundColor: '#141416' }} />
            <View style={{ flex: 1.1, backgroundColor: '#FFFFFF' }} />
            <View style={{ flex: 1.1, backgroundColor: '#141416' }} />
            <View style={{ flex: 1.1, backgroundColor: '#FFFFFF' }} />
            <View style={{ flex: 0.85, backgroundColor: '#141416' }} />

            <View
              style={{
                position: 'absolute',
                top: bandTop,
                left: 0,
                right: 0,
                height: bandH,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <View style={{ flex: 0.85 }} />
              <View style={{ flex: 1.1, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: '#1D4ED8', fontSize: Math.max(9, Math.round(w * 0.22)), fontWeight: '900' }}>
                  {letters[0] || 'N'}
                </Text>
              </View>
              <View style={{ flex: 1.1, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: '#2563EB', fontSize: Math.max(9, Math.round(w * 0.22)), fontWeight: '900' }}>
                  {letters[1] || 'E'}
                </Text>
              </View>
              <View style={{ flex: 1.1, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: '#1D4ED8', fontSize: Math.max(9, Math.round(w * 0.22)), fontWeight: '900' }}>
                  {letters[2] || 'W'}
                </Text>
              </View>
              <View style={{ flex: 0.85 }} />
            </View>
          </View>
        </View>
      </View>
    );
  }

  // 3. MERSEYSIDE REDS (LIV)
  if (theme.styleId === 'c33_liv_crest') {
    const outerBorder = Math.max(2.5, Math.round(w * 0.075));
    const bandHeight = Math.max(15, Math.round(h * 0.34));
    const bandTop = Math.max(4, Math.round(h * 0.11));
    const shapeRadius = {
      borderTopLeftRadius: Math.round(w * 0.14),
      borderTopRightRadius: Math.round(w * 0.14),
      borderBottomLeftRadius: Math.round(w * 0.52),
      borderBottomRightRadius: Math.round(w * 0.52),
    };

    return (
      <View style={{ width: Math.round(w * 1.15), height: h, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <View
          style={{
            width: w,
            height: h,
            ...shapeRadius,
            backgroundColor: '#C8102E',
            borderWidth: outerBorder,
            borderColor: '#00B2A9',
            overflow: 'hidden',
            shadowColor: '#000000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.4,
            shadowRadius: 3,
            elevation: 3,
          }}
        >
          <View
            style={{
              position: 'absolute',
              top: bandTop,
              left: 0,
              right: 0,
              height: bandHeight,
              backgroundColor: '#FFFFFF',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text
              numberOfLines={1}
              style={{
                color: '#008F87',
                fontSize: Math.max(9, Math.round(w * 0.22)),
                fontWeight: '900',
                letterSpacing: 0.6,
              }}
            >
              {code}
            </Text>
          </View>
        </View>
      </View>
    );
  }

  // 4. WEST LONDON BLUES (CHE)
  if (theme.styleId === 'c34_che_crest') {
    const d = w;
    const ringThick = Math.max(5, Math.round(d * 0.15));

    return (
      <View style={{ width: Math.round(w * 1.15), height: h, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <View
          style={{
            width: d,
            height: d,
            borderRadius: Math.round(d * 0.5),
            backgroundColor: '#FFFFFF',
            borderWidth: ringThick,
            borderColor: '#034694',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            shadowColor: '#000000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.4,
            shadowRadius: 3,
            elevation: 3,
          }}
        >
          <Text
            numberOfLines={1}
            style={{
              color: '#034694',
              fontSize: Math.max(10, Math.round(d * 0.24)),
              fontWeight: '900',
              letterSpacing: 0.5,
            }}
          >
            {code}
          </Text>
        </View>
      </View>
    );
  }

  // 5. RED DEVILS FC (MUN)
  if (theme.styleId === 'c35_mun_crest') {
    const d = w;
    const rimThick = Math.max(3, Math.round(d * 0.085));
    const shieldW = Math.round(d * 0.58);
    const shieldH = Math.round(d * 0.64);
    const topH = Math.round(shieldH * 0.44);

    return (
      <View style={{ width: Math.round(w * 1.15), height: h, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <View
          style={{
            width: d,
            height: d,
            borderRadius: Math.round(d * 0.5),
            backgroundColor: '#1C1917',
            borderWidth: rimThick,
            borderColor: '#DA291C',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            shadowColor: '#000000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.4,
            shadowRadius: 3,
            elevation: 3,
          }}
        >
          <View
            style={{
              width: shieldW,
              height: shieldH,
              borderTopLeftRadius: Math.max(3, Math.round(shieldW * 0.14)),
              borderTopRightRadius: Math.max(3, Math.round(shieldW * 0.14)),
              borderBottomLeftRadius: Math.round(shieldW * 0.52),
              borderBottomRightRadius: Math.round(shieldW * 0.52),
              borderWidth: 1.5,
              borderColor: '#FBE122',
              overflow: 'hidden',
              backgroundColor: '#FBE122',
            }}
          >
            <View
              style={{
                height: topH,
                width: '100%',
                backgroundColor: '#DA291C',
                alignItems: 'center',
                justifyContent: 'center',
                borderBottomWidth: 1,
                borderBottomColor: '#141416',
              }}
            >
              <Text
                numberOfLines={1}
                style={{
                  color: '#09090B',
                  fontSize: Math.max(8, Math.round(d * 0.165)),
                  fontWeight: '900',
                  letterSpacing: 0.4,
                }}
              >
                {code}
              </Text>
            </View>

            <View style={{ flex: 1, backgroundColor: '#FBE122', alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ width: Math.round(shieldW * 0.52), height: Math.round(shieldH * 0.44), alignItems: 'center', justifyContent: 'flex-start' }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', width: '100%', height: Math.round(shieldH * 0.14) }}>
                  <View style={{ width: 2.5, height: '100%', backgroundColor: '#DA291C', borderRadius: 1 }} />
                  <View style={{ width: 3, height: '125%', backgroundColor: '#DA291C', borderRadius: 1 }} />
                  <View style={{ width: 2.5, height: '100%', backgroundColor: '#DA291C', borderRadius: 1 }} />
                </View>
                <View style={{ width: '100%', height: 2.5, backgroundColor: '#DA291C', borderRadius: 1 }} />
                <View style={{ width: 3, flex: 1, backgroundColor: '#DA291C', borderRadius: 1 }} />
              </View>
            </View>
          </View>
        </View>
      </View>
    );
  }

  // 6. NORTH LONDON SPURS (TOT) — Çapraz kare, sarı TOT, kutusuz aynı yerde
  if (theme.styleId === 'c36_tot_crest') {
    const sq = Math.max(24, Math.round(w * 0.74));
    return (
      <View style={{ width: Math.round(w * 1.15), height: h, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <View
          style={{
            width: sq,
            height: sq,
            borderRadius: 4,
            backgroundColor: '#FFFFFF',
            borderWidth: 2.2,
            borderColor: '#132257',
            transform: [{ rotate: '45deg' }],
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            shadowColor: '#000000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.4,
            shadowRadius: 3,
            elevation: 3,
          }}
        >
          <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: '50%', backgroundColor: '#132257' }} />
          <View style={{ transform: [{ rotate: '-45deg' }], alignItems: 'center', justifyContent: 'center' }}>
            <Text
              numberOfLines={1}
              style={{
                color: '#FACC15',
                fontSize: Math.max(8.5, Math.round(sq * 0.29)),
                fontWeight: '900',
                textShadowColor: 'rgba(11, 17, 32, 0.85)',
                textShadowOffset: { width: 0, height: 1 },
                textShadowRadius: 1.5,
              }}
            >
              {code}
            </Text>
          </View>
        </View>
      </View>
    );
  }

  // 7. BIRMINGHAM LIONS (AVL) — Alttaki gök mavisi kısımda bordo LIONS
  if (theme.styleId === 'c37_avl_crest') {
    const topH = Math.max(12, Math.round(h * 0.42));
    return (
      <View style={{ width: Math.round(w * 1.15), height: h, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <View
          style={{
            width: w,
            height: h,
            borderTopLeftRadius: Math.round(w * 0.16),
            borderTopRightRadius: Math.round(w * 0.16),
            borderBottomLeftRadius: Math.round(w * 0.54),
            borderBottomRightRadius: Math.round(w * 0.54),
            borderWidth: 2,
            borderColor: '#670E36',
            overflow: 'hidden',
            backgroundColor: '#95BFE5',
            shadowColor: '#000000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.4,
            shadowRadius: 3,
            elevation: 3,
          }}
        >
          <View
            style={{
              height: topH,
              width: '100%',
              backgroundColor: '#670E36',
              alignItems: 'center',
              justifyContent: 'center',
              borderBottomWidth: 1.5,
              borderBottomColor: '#FEE505',
            }}
          >
            <Text numberOfLines={1} style={{ color: '#FEE505', fontSize: Math.max(8, Math.round(w * 0.2)), fontWeight: '900', letterSpacing: 0.4 }}>
              {code}
            </Text>
          </View>
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 3 }}>
            <Text numberOfLines={1} style={{ color: '#670E36', fontSize: Math.max(7, Math.round(w * 0.17)), fontWeight: '900', letterSpacing: 0.4 }}>
              LIONS
            </Text>
          </View>
        </View>
      </View>
    );
  }

  // 8. AFC TIGERS (HUL) — Alttaki turuncu kısımda siyah TIGERS
  if (theme.styleId === 'c38_hul_crest') {
    const topH = Math.max(12, Math.round(h * 0.42));
    return (
      <View style={{ width: Math.round(w * 1.15), height: h, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <View
          style={{
            width: w,
            height: h,
            borderTopLeftRadius: Math.round(w * 0.16),
            borderTopRightRadius: Math.round(w * 0.16),
            borderBottomLeftRadius: Math.round(w * 0.54),
            borderBottomRightRadius: Math.round(w * 0.54),
            borderWidth: 2,
            borderColor: '#141416',
            overflow: 'hidden',
            backgroundColor: '#F5A12D',
            shadowColor: '#000000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.4,
            shadowRadius: 3,
            elevation: 3,
          }}
        >
          <View
            style={{
              height: topH,
              width: '100%',
              backgroundColor: '#141416',
              alignItems: 'center',
              justifyContent: 'center',
              borderBottomWidth: 1.5,
              borderBottomColor: '#F5A12D',
            }}
          >
            <Text numberOfLines={1} style={{ color: '#FFFFFF', fontSize: Math.max(8, Math.round(w * 0.2)), fontWeight: '900', letterSpacing: 0.4 }}>
              {code}
            </Text>
          </View>
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 3 }}>
            <Text numberOfLines={1} style={{ color: '#141416', fontSize: Math.max(7, Math.round(w * 0.17)), fontWeight: '900', letterSpacing: 0.4 }}>
              TIGERS
            </Text>
          </View>
        </View>
      </View>
    );
  }

  // 9. SHERWOOD REDS (NFO) — Yeni özel logo (kırmızı kalkan, iki yıldız, beyaz orta bant)
  if (theme.styleId === 'c39_nfo_crest') {
    const starSz = Math.max(4, Math.round(w * 0.1));
    return (
      <View style={{ width: Math.round(w * 1.15), height: h, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <View
          style={{
            width: w,
            height: h,
            borderTopLeftRadius: Math.round(w * 0.24),
            borderTopRightRadius: Math.round(w * 0.24),
            borderBottomLeftRadius: Math.round(w * 0.5),
            borderBottomRightRadius: Math.round(w * 0.5),
            borderWidth: 2,
            borderColor: '#FFFFFF',
            backgroundColor: '#DD0000',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            shadowColor: '#000000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.4,
            shadowRadius: 3,
            elevation: 3,
          }}
        >
          <View style={{ flexDirection: 'row', gap: 4, marginBottom: 2 }}>
            <View style={{ width: starSz, height: starSz, borderRadius: 999, backgroundColor: '#FACC15' }} />
            <View style={{ width: starSz, height: starSz, borderRadius: 999, backgroundColor: '#FACC15' }} />
          </View>
          <View style={{ width: '100%', backgroundColor: '#FFFFFF', paddingVertical: 1, alignItems: 'center', justifyContent: 'center' }}>
            <Text numberOfLines={1} style={{ color: '#DD0000', fontSize: Math.max(8, Math.round(w * 0.2)), fontWeight: '900', letterSpacing: 0.4 }}>
              {code}
            </Text>
          </View>
        </View>
      </View>
    );
  }

  // 10-16. ALT LİGLER (İNGİLTERE, ALMANYA, FRANSA, İTALYA, İSPANYA 2. LİG) ÖZEL LOGOLARI
  if (
    theme.styleId === 'c40_div2_round_ring' ||
    theme.styleId === 'c41_div2_shield_band' ||
    theme.styleId === 'c42_div2_shield_stripes' ||
    theme.styleId === 'c43_div2_hex_badge' ||
    theme.styleId === 'c44_div2_ellipse_frame' ||
    theme.styleId === 'c45_div2_diamond_crest' ||
    theme.styleId === 'c46_div2_sash_shield'
  ) {
    const isRound = theme.styleId === 'c40_div2_round_ring';
    const isEllipse = theme.styleId === 'c44_div2_ellipse_frame';
    const isDiamond = theme.styleId === 'c45_div2_diamond_crest';
    const isHex = theme.styleId === 'c43_div2_hex_badge';

    const shapeBox = isRound
      ? { width: w, height: w, borderRadius: Math.round(w * 0.5) }
      : isEllipse
        ? { width: Math.round(w * 1.08), height: Math.round(h * 0.86), borderRadius: Math.round(w * 0.54) }
        : isDiamond
          ? { width: Math.round(w * 0.8), height: Math.round(w * 0.8), borderRadius: 5, transform: [{ rotate: '45deg' }] }
          : isHex
            ? { width: w, height: h, borderRadius: Math.round(w * 0.28) }
            : {
                width: w,
                height: h,
                borderTopLeftRadius: Math.round(w * 0.14),
                borderTopRightRadius: Math.round(w * 0.14),
                borderBottomLeftRadius: Math.round(w * 0.52),
                borderBottomRightRadius: Math.round(w * 0.52),
              };

    return (
      <View style={{ width: Math.round(w * 1.15), height: h, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <View
          style={{
            ...shapeBox,
            backgroundColor: theme.primary,
            borderWidth: 2,
            borderColor: theme.trim,
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            shadowColor: '#000000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.4,
            shadowRadius: 3,
            elevation: 3,
          }}
        >
          {theme.styleId === 'c41_div2_shield_band' && (
            <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: Math.max(8, Math.round(h * 0.34)), backgroundColor: theme.secondary }} />
          )}
          {theme.styleId === 'c42_div2_shield_stripes' && (
            <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, flexDirection: 'row' }}>
              <View style={{ flex: 1, backgroundColor: theme.primary }} />
              <View style={{ flex: 1, backgroundColor: theme.secondary }} />
              <View style={{ flex: 1, backgroundColor: theme.primary }} />
              <View style={{ flex: 1, backgroundColor: theme.secondary }} />
            </View>
          )}
          {theme.styleId === 'c46_div2_sash_shield' && (
            <View
              style={{
                position: 'absolute',
                width: w * 1.8,
                height: Math.max(6, Math.round(h * 0.24)),
                backgroundColor: theme.secondary,
                transform: [{ rotate: '-35deg' }],
              }}
            />
          )}
          <View
            style={{
              transform: isDiamond ? [{ rotate: '-45deg' }] : undefined,
              backgroundColor: 'rgba(11, 17, 32, 0.78)',
              borderWidth: 1,
              borderColor: theme.secondary,
              borderRadius: 4,
              paddingHorizontal: 3,
              paddingVertical: 0.5,
            }}
          >
            <Text
              numberOfLines={1}
              style={{
                color: '#FFFFFF',
                fontSize: code.length >= 4 ? Math.max(7.5, Math.round(w * 0.18)) : Math.max(8.5, Math.round(w * 0.22)),
                fontWeight: '900',
                letterSpacing: 0.3,
              }}
            >
              {code}
            </Text>
          </View>
        </View>
      </View>
    );
  }

  // MERSEYSIDE BLUES (EVE) — Renkler ters çevrilmiş: dış beyaz çerçeve, iç mavi zemin, beyaz kule figürü ve EVE yazısı
  if (theme.styleId === 'c52_eve_crest') {
    const d = w;
    const ringBorder = Math.max(3.5, Math.round(d * 0.11));
    const towerW = Math.max(10, Math.round(d * 0.34));
    const towerH = Math.max(14, Math.round(d * 0.46));
    const crownH = Math.max(3, Math.round(towerH * 0.22));
    return (
      <View style={{ width: Math.round(w * 1.15), height: h, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <View
          style={{
            width: d,
            height: d,
            borderRadius: Math.round(d * 0.5),
            backgroundColor: '#003399',
            borderWidth: ringBorder,
            borderColor: '#FFFFFF',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            shadowColor: '#000000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.4,
            shadowRadius: 3,
            elevation: 3,
          }}
        >
          <View style={{ width: towerW, height: towerH, alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ width: '100%', height: crownH, flexDirection: 'row', justifyContent: 'space-between' }}>
              <View style={{ width: Math.max(2, Math.round(towerW * 0.22)), height: '100%', backgroundColor: '#FFFFFF' }} />
              <View style={{ width: Math.max(2, Math.round(towerW * 0.22)), height: '100%', backgroundColor: '#FFFFFF' }} />
              <View style={{ width: Math.max(2, Math.round(towerW * 0.22)), height: '100%', backgroundColor: '#FFFFFF' }} />
            </View>
            <View style={{ flex: 1, width: '78%', backgroundColor: '#FFFFFF', borderBottomLeftRadius: 2, borderBottomRightRadius: 2, alignItems: 'center', justifyContent: 'center' }}>
              <Text
                numberOfLines={1}
                style={{
                  color: '#003399',
                  fontSize: Math.max(6.5, Math.round(d * 0.13)),
                  fontWeight: '900',
                  letterSpacing: 0.2,
                }}
              >
                {code}
              </Text>
            </View>
          </View>
        </View>
      </View>
    );
  }

  // AFC BLACK CATS (SUN) — Kırmızı-beyaz çubuklu kalkan, altında siyah zemin üzerinde altın/beyaz SUN
  if (theme.styleId === 'c53_sun_crest') {
    const baseBandH = Math.max(10, Math.round(h * 0.34));
    return (
      <View style={{ width: Math.round(w * 1.15), height: h, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <View
          style={{
            width: w,
            height: h,
            borderTopLeftRadius: Math.round(w * 0.14),
            borderTopRightRadius: Math.round(w * 0.14),
            borderBottomLeftRadius: Math.round(w * 0.52),
            borderBottomRightRadius: Math.round(w * 0.52),
            borderWidth: 2,
            borderColor: '#141416',
            overflow: 'hidden',
            backgroundColor: '#FFFFFF',
            shadowColor: '#000000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.4,
            shadowRadius: 3,
            elevation: 3,
          }}
        >
          <View style={{ flex: 1, flexDirection: 'row' }}>
            <View style={{ flex: 1, backgroundColor: '#EB172B' }} />
            <View style={{ flex: 1, backgroundColor: '#FFFFFF' }} />
            <View style={{ flex: 1, backgroundColor: '#EB172B' }} />
            <View style={{ flex: 1, backgroundColor: '#FFFFFF' }} />
            <View style={{ flex: 1, backgroundColor: '#EB172B' }} />
          </View>
          <View
            style={{
              height: baseBandH,
              width: '100%',
              backgroundColor: '#141416',
              borderTopWidth: 1.5,
              borderTopColor: '#D4AF37',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text
              numberOfLines={1}
              style={{
                color: '#FACC15',
                fontSize: Math.max(8, Math.round(w * 0.2)),
                fontWeight: '900',
                letterSpacing: 0.5,
              }}
            >
              {code}
            </Text>
          </View>
        </View>
      </View>
    );
  }

  // SKY BLUES FC (COV) — Beyaz şeritlerden birinde COV diğerinde SKY BLUES
  if (theme.styleId === 'c54_cov_crest') {
    const ballSz = Math.max(12, Math.round(w * 0.36));
    const ribbonH = Math.max(7, Math.round(h * 0.2));
    const towerBarH = Math.max(6, Math.round(h * 0.18));
    return (
      <View style={{ width: Math.round(w * 1.15), height: h, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <View
          style={{
            width: w,
            height: h,
            borderRadius: Math.round(w * 0.22),
            backgroundColor: '#0B1120',
            borderWidth: 1.5,
            borderColor: '#77C5E8',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingVertical: 2,
            overflow: 'hidden',
            shadowColor: '#000000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.4,
            shadowRadius: 3,
            elevation: 3,
          }}
        >
          <View
            style={{
              width: '94%',
              height: ribbonH,
              backgroundColor: '#FFFFFF',
              borderWidth: 1.5,
              borderColor: '#DC2626',
              borderRadius: 999,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text
              numberOfLines={1}
              style={{
                color: '#141416',
                fontSize: Math.max(6.5, Math.round(w * 0.14)),
                fontWeight: '900',
                letterSpacing: 0.4,
              }}
            >
              {code}
            </Text>
          </View>

          <View style={{ alignItems: 'center', justifyContent: 'center', flex: 1 }}>
            <View style={{ flexDirection: 'row', gap: 2, height: towerBarH, alignItems: 'flex-end' }}>
              <View style={{ width: 3.5, height: '100%', backgroundColor: '#D4AF37', borderTopLeftRadius: 1, borderTopRightRadius: 1 }} />
              <View style={{ width: 3.5, height: '100%', backgroundColor: '#D4AF37', borderTopLeftRadius: 1, borderTopRightRadius: 1 }} />
              <View style={{ width: 3.5, height: '100%', backgroundColor: '#D4AF37', borderTopLeftRadius: 1, borderTopRightRadius: 1 }} />
            </View>
            <View
              style={{
                width: ballSz,
                height: ballSz,
                borderRadius: Math.round(ballSz * 0.5),
                backgroundColor: '#FFFFFF',
                borderWidth: 1.5,
                borderColor: '#38BDF8',
                alignItems: 'center',
                justifyContent: 'center',
                marginTop: 1,
              }}
            >
              <View style={{ width: Math.round(ballSz * 0.42), height: Math.round(ballSz * 0.42), borderRadius: 999, backgroundColor: '#38BDF8' }} />
            </View>
          </View>

          <View
            style={{
              width: '94%',
              height: ribbonH,
              backgroundColor: '#FFFFFF',
              borderWidth: 1.5,
              borderColor: '#DC2626',
              borderRadius: 999,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text
              numberOfLines={1}
              style={{
                color: '#141416',
                fontSize: Math.max(5.5, Math.round(w * 0.105)),
                fontWeight: '900',
                letterSpacing: 0.15,
              }}
            >
              SKY BLUES
            </Text>
          </View>
        </View>
      </View>
    );
  }

  // PEACOCKS WHITES (LEE) — Sarı çerçeveli mavi-sarı çapraz şeritli kalkan ve ortada dikey beyaz kabartmalı LEE
  if (theme.styleId === 'c55_lee_crest') {
    const roseSz = Math.max(7, Math.round(w * 0.2));
    const pillW = Math.max(12, Math.round(w * 0.34));
    const pillH = Math.max(18, Math.round(h * 0.52));
    return (
      <View style={{ width: Math.round(w * 1.15), height: h, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <View
          style={{
            width: w,
            height: h,
            borderTopLeftRadius: Math.round(w * 0.16),
            borderTopRightRadius: Math.round(w * 0.16),
            borderBottomLeftRadius: Math.round(w * 0.54),
            borderBottomRightRadius: Math.round(w * 0.54),
            borderWidth: Math.max(2.5, Math.round(w * 0.08)),
            borderColor: '#FFCD00',
            backgroundColor: '#1D428A',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            shadowColor: '#000000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.4,
            shadowRadius: 3,
            elevation: 3,
          }}
        >
          <View
            style={{
              position: 'absolute',
              width: w * 1.8,
              height: Math.max(4, Math.round(h * 0.13)),
              backgroundColor: '#FFCD00',
              transform: [{ rotate: '35deg' }],
            }}
          />
          <View
            style={{
              position: 'absolute',
              width: w * 1.8,
              height: Math.max(4, Math.round(h * 0.13)),
              backgroundColor: '#FFCD00',
              transform: [{ rotate: '-35deg' }],
            }}
          />
          <View
            style={{
              position: 'absolute',
              top: Math.max(2, Math.round(h * 0.06)),
              width: roseSz,
              height: roseSz,
              borderRadius: Math.round(roseSz * 0.5),
              backgroundColor: '#FFFFFF',
              borderWidth: 1,
              borderColor: '#1D428A',
            }}
          />
          <View
            style={{
              width: pillW,
              height: pillH,
              backgroundColor: '#FFFFFF',
              borderWidth: 1.2,
              borderColor: '#1D428A',
              borderRadius: 4,
              alignItems: 'center',
              justifyContent: 'center',
              paddingVertical: 1,
              shadowColor: '#000000',
              shadowOffset: { width: 0, height: 1 },
              shadowOpacity: 0.35,
              shadowRadius: 1.5,
              elevation: 2,
            }}
          >
            {code.split('').map((ch, idx) => (
              <Text
                key={`${ch}-${idx}`}
                style={{
                  color: '#1D428A',
                  fontSize: Math.max(6.5, Math.round(pillH / Math.max(3, code.length) * 0.85)),
                  lineHeight: Math.max(7.5, Math.round(pillH / Math.max(3, code.length) * 0.95)),
                  fontWeight: '900',
                }}
              >
                {ch}
              </Text>
            ))}
          </View>
        </View>
      </View>
    );
  }

  // SOUTH COAST SEAGULLS (BHA) — Mavi iç daire, beyaz halka, mavi çerçeve, martı ve BHA (alttaki ALBION yazısı kaldırıldı)
  if (theme.styleId === 'c56_bha_crest') {
    const d = w;
    const outerRing = Math.max(2, Math.round(d * 0.055));
    const whiteRing = Math.max(5, Math.round(d * 0.14));
    const gullW = Math.max(18, Math.round(d * 0.52));
    return (
      <View style={{ width: Math.round(w * 1.15), height: h, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <View
          style={{
            width: d,
            height: d,
            borderRadius: Math.round(d * 0.5),
            backgroundColor: '#FFFFFF',
            borderWidth: outerRing,
            borderColor: '#0057B8',
            padding: whiteRing,
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            shadowColor: '#000000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.4,
            shadowRadius: 3,
            elevation: 3,
          }}
        >
          <View
            style={{
              flex: 1,
              width: '100%',
              borderRadius: Math.round(d * 0.5),
              backgroundColor: '#0057B8',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 2,
              paddingVertical: Math.max(2, Math.round(d * 0.04)),
            }}
          >
            <Text
              numberOfLines={1}
              style={{
                color: '#FFFFFF',
                fontSize: Math.max(6.5, Math.round(d * 0.13)),
                fontWeight: '900',
                letterSpacing: 0.3,
              }}
            >
              {code}
            </Text>
            <View style={{ width: gullW, height: Math.max(6, Math.round(d * 0.18)), alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', width: '100%' }}>
                <View style={{ flex: 1, height: 2.5, backgroundColor: '#FFFFFF', borderRadius: 2, transform: [{ rotate: '-10deg' }] }} />
                <View style={{ width: Math.max(5, Math.round(gullW * 0.24)), height: 3.5, backgroundColor: '#FFFFFF', borderRadius: 2 }} />
                <View style={{ width: Math.max(4, Math.round(gullW * 0.16)), height: 2.5, backgroundColor: '#FFCD00', borderRadius: 1 }} />
              </View>
            </View>
          </View>
        </View>
      </View>
    );
  }

  // SOUTH LONDON EAGLES (CRY) — Mavi-beyaz kartal, kule hatları, kırmızı top ve altta CRYSTAL PALACE / CRY şeridi
  if (theme.styleId === 'c57_cry_crest') {
    const ribbonH = Math.max(10, Math.round(h * 0.26));
    const ballSz = Math.max(8, Math.round(w * 0.22));
    return (
      <View style={{ width: Math.round(w * 1.15), height: h, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <View
          style={{
            width: w,
            height: h,
            borderTopLeftRadius: Math.round(w * 0.22),
            borderTopRightRadius: Math.round(w * 0.22),
            borderBottomLeftRadius: Math.round(w * 0.45),
            borderBottomRightRadius: Math.round(w * 0.45),
            borderWidth: 1.5,
            borderColor: '#1B458F',
            backgroundColor: '#0B1120',
            alignItems: 'center',
            justifyContent: 'space-between',
            overflow: 'hidden',
            paddingTop: 2,
            shadowColor: '#000000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.4,
            shadowRadius: 3,
            elevation: 3,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 2, flex: 1, paddingBottom: 2 }}>
            <View style={{ width: 3, height: '65%', backgroundColor: '#CBD5E1' }} />
            <View style={{ width: Math.max(10, Math.round(w * 0.28)), height: '85%', backgroundColor: '#1B458F', borderWidth: 1, borderColor: '#FFFFFF', borderRadius: 3, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ width: 4, height: 4, borderRadius: 999, backgroundColor: '#FFFFFF' }} />
            </View>
            <View style={{ width: ballSz, height: ballSz, borderRadius: Math.round(ballSz * 0.5), backgroundColor: '#C4122E', borderWidth: 1, borderColor: '#FFFFFF' }} />
            <View style={{ width: Math.max(10, Math.round(w * 0.28)), height: '85%', backgroundColor: '#1B458F', borderWidth: 1, borderColor: '#FFFFFF', borderRadius: 3, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ width: 4, height: 4, borderRadius: 999, backgroundColor: '#FFFFFF' }} />
            </View>
            <View style={{ width: 3, height: '65%', backgroundColor: '#CBD5E1' }} />
          </View>
          <View
            style={{
              width: '100%',
              height: ribbonH,
              backgroundColor: '#1B458F',
              borderTopWidth: 1.5,
              borderTopColor: '#C4122E',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text
              numberOfLines={1}
              style={{
                color: '#FFFFFF',
                fontSize: Math.max(7.5, Math.round(w * 0.18)),
                fontWeight: '900',
                letterSpacing: 0.4,
              }}
            >
              {code}
            </Text>
          </View>
        </View>
      </View>
    );
  }

  // BEEHIVE FC (BRE) — Kırmızı dış halka, üstte BRE, iç beyaz dairede sarı-siyah arı ve altta 18 • 89
  if (theme.styleId === 'c58_bre_crest') {
    const d = w;
    const outerRing = Math.max(5, Math.round(d * 0.15));
    const beeW = Math.max(10, Math.round(d * 0.28));
    const beeH = Math.max(14, Math.round(d * 0.38));
    return (
      <View style={{ width: Math.round(w * 1.15), height: h, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <View
          style={{
            width: d,
            height: d,
            borderRadius: Math.round(d * 0.5),
            backgroundColor: '#FFFFFF',
            borderWidth: outerRing,
            borderColor: '#E30613',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            shadowColor: '#000000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.4,
            shadowRadius: 3,
            elevation: 3,
          }}
        >
          <View style={{ position: 'absolute', top: 1, left: 0, right: 0, alignItems: 'center' }}>
            <Text numberOfLines={1} style={{ color: '#FFFFFF', fontSize: Math.max(6, Math.round(d * 0.11)), fontWeight: '900', letterSpacing: 0.3 }}>
              {code}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 2 }}>
            <View style={{ width: Math.max(6, Math.round(beeW * 0.65)), height: 2, backgroundColor: '#141416' }} />
            <View style={{ width: beeW, height: beeH, borderRadius: Math.round(beeW * 0.5), backgroundColor: '#FACC15', borderWidth: 1.2, borderColor: '#141416', overflow: 'hidden', justifyContent: 'space-around' }}>
              <View style={{ height: 2.5, backgroundColor: '#141416', width: '100%' }} />
              <View style={{ height: 2.5, backgroundColor: '#141416', width: '100%' }} />
            </View>
            <View style={{ width: Math.max(6, Math.round(beeW * 0.65)), height: 2, backgroundColor: '#141416' }} />
          </View>
          <View style={{ position: 'absolute', bottom: 1, left: 0, right: 0, alignItems: 'center' }}>
            <Text numberOfLines={1} style={{ color: '#FFFFFF', fontSize: Math.max(5, Math.round(d * 0.09)), fontWeight: '900' }}>
              18 • 89
            </Text>
          </View>
        </View>
      </View>
    );
  }

  // TRACTOR BOYS FC (IPS) — Kırmızı çerçeveli kalkan, üstte mavi IPS bandı, ortada beyaz at & top, altta dalgalı şerit
  if (theme.styleId === 'c59_ips_crest') {
    const topBandH = Math.max(10, Math.round(h * 0.24));
    const waveBandH = Math.max(6, Math.round(h * 0.15));
    return (
      <View style={{ width: Math.round(w * 1.15), height: h, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <View
          style={{
            width: w,
            height: h,
            borderTopLeftRadius: Math.round(w * 0.12),
            borderTopRightRadius: Math.round(w * 0.12),
            borderBottomLeftRadius: Math.round(w * 0.45),
            borderBottomRightRadius: Math.round(w * 0.45),
            borderWidth: Math.max(2.5, Math.round(w * 0.08)),
            borderColor: '#DC2626',
            backgroundColor: '#0044A9',
            overflow: 'hidden',
            alignItems: 'center',
            justifyContent: 'space-between',
            shadowColor: '#000000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.4,
            shadowRadius: 3,
            elevation: 3,
          }}
        >
          <View style={{ width: '100%', height: topBandH, backgroundColor: '#0044A9', borderBottomWidth: 1.5, borderBottomColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
            <Text numberOfLines={1} style={{ color: '#FFFFFF', fontSize: Math.max(7.5, Math.round(w * 0.18)), fontWeight: '900', letterSpacing: 0.4 }}>
              {code}
            </Text>
          </View>
          <View style={{ flex: 1, width: '100%', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}>
            <View style={{ width: Math.max(14, Math.round(w * 0.44)), height: Math.max(10, Math.round(h * 0.26)), backgroundColor: '#FFFFFF', borderRadius: 4, alignItems: 'flex-end', justifyContent: 'flex-end', padding: 2 }}>
              <View style={{ width: 5, height: 5, borderRadius: 999, backgroundColor: '#0044A9', borderWidth: 1, borderColor: '#DC2626' }} />
            </View>
          </View>
          <View style={{ width: '100%', height: waveBandH, backgroundColor: '#0044A9', borderTopWidth: 1.5, borderTopColor: '#FFFFFF', justifyContent: 'center', gap: 2, paddingHorizontal: 3 }}>
            <View style={{ height: 1.5, backgroundColor: '#FFFFFF', width: '100%' }} />
            <View style={{ height: 1.5, backgroundColor: '#FFFFFF', width: '100%' }} />
          </View>
        </View>
      </View>
    );
  }

  // COTTAGERS WHITES (FUL) — Siyah beyaz kırmızı beyaz siyah 5 parçalı çubuklu, üst kısımda kırmızı F, beyaz U, kırmızı L
  if (theme.styleId === 'c60_ful_crest') {
    const letters = (code || 'FUL').slice(0, 3).split('');
    const bandTop = Math.max(2, Math.round(h * 0.14));
    const bandH = Math.max(12, Math.round(h * 0.32));
    const shapeRadius = {
      borderTopLeftRadius: Math.round(w * 0.14),
      borderTopRightRadius: Math.round(w * 0.14),
      borderBottomLeftRadius: Math.round(w * 0.52),
      borderBottomRightRadius: Math.round(w * 0.52),
    };
    return (
      <View style={{ width: Math.round(w * 1.15), height: h, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <View
          style={{
            width: w,
            height: h,
            ...shapeRadius,
            borderWidth: 2,
            borderColor: '#141416',
            overflow: 'hidden',
            flexDirection: 'row',
            shadowColor: '#000000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.4,
            shadowRadius: 3,
            elevation: 3,
          }}
        >
          <View style={{ flex: 0.85, backgroundColor: '#141416' }} />
          <View style={{ flex: 1.1, backgroundColor: '#FFFFFF' }} />
          <View style={{ flex: 1.1, backgroundColor: '#DC2626' }} />
          <View style={{ flex: 1.1, backgroundColor: '#FFFFFF' }} />
          <View style={{ flex: 0.85, backgroundColor: '#141416' }} />

          <View
            style={{
              position: 'absolute',
              top: bandTop,
              left: 0,
              right: 0,
              height: bandH,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <View style={{ flex: 0.85 }} />
            <View style={{ flex: 1.1, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: '#DC2626', fontSize: Math.max(9, Math.round(w * 0.22)), fontWeight: '900' }}>
                {letters[0] || 'F'}
              </Text>
            </View>
            <View style={{ flex: 1.1, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: '#FFFFFF', fontSize: Math.max(9, Math.round(w * 0.22)), fontWeight: '900' }}>
                {letters[1] || 'U'}
              </Text>
            </View>
            <View style={{ flex: 1.1, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: '#DC2626', fontSize: Math.max(9, Math.round(w * 0.22)), fontWeight: '900' }}>
                {letters[2] || 'L'}
              </Text>
            </View>
            <View style={{ flex: 0.85 }} />
          </View>
        </View>
      </View>
    );
  }

  // AFC CHERRY GROVE (BOU) — Kalkan formunda ortadan ikiye bölünmüş: sol kırmızı, sağ kırmızı-siyah çubuklu, sol üst-orta altın BOU
  if (theme.styleId === 'c61_bou_crest') {
    const shapeRadius = {
      borderTopLeftRadius: Math.round(w * 0.14),
      borderTopRightRadius: Math.round(w * 0.14),
      borderBottomLeftRadius: Math.round(w * 0.52),
      borderBottomRightRadius: Math.round(w * 0.52),
    };
    return (
      <View style={{ width: Math.round(w * 1.15), height: h, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <View
          style={{
            width: w,
            height: h,
            ...shapeRadius,
            borderWidth: 2,
            borderColor: '#D4AF37',
            overflow: 'hidden',
            flexDirection: 'row',
            shadowColor: '#000000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.4,
            shadowRadius: 3,
            elevation: 3,
          }}
        >
          <View
            style={{
              flex: 1,
              backgroundColor: '#DA291C',
              alignItems: 'center',
              justifyContent: 'flex-start',
              paddingTop: Math.max(4, Math.round(h * 0.14)),
            }}
          >
            <Text
              numberOfLines={1}
              style={{
                color: '#FACC15',
                fontSize: Math.max(8, Math.round(w * 0.19)),
                fontWeight: '900',
                letterSpacing: 0.3,
              }}
            >
              {code}
            </Text>
          </View>
          <View style={{ flex: 1, flexDirection: 'row' }}>
            <View style={{ flex: 1, backgroundColor: '#DA291C' }} />
            <View style={{ flex: 1, backgroundColor: '#141416' }} />
            <View style={{ flex: 1, backgroundColor: '#DA291C' }} />
            <View style={{ flex: 1, backgroundColor: '#141416' }} />
          </View>
        </View>
      </View>
    );
  }

  // DİĞER LİGLER İÇİN GERÇEK KULÜP RENK & FORMLARINA UYARLANMIŞ ÖZEL TASARIMLAR
  if (theme.styleId === 'c63_world_club_crest') {
    const hVal = hashStr(teamName);
    const variant = hVal % 6;
    const isLight = (hex: string) => {
      const c = hex.replace('#', '').trim();
      if (c.length !== 6) return false;
      const r = parseInt(c.slice(0, 2), 16);
      const g = parseInt(c.slice(2, 4), 16);
      const b = parseInt(c.slice(4, 6), 16);
      return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62;
    };
    const bothLight = isLight(theme.primary) && isLight(theme.secondary);
    const boxStyle =
      variant === 0
        ? { width: w, height: w, borderRadius: Math.round(w * 0.5) }
        : variant === 1
          ? { width: w, height: h, borderTopLeftRadius: Math.round(w * 0.15), borderTopRightRadius: Math.round(w * 0.15), borderBottomLeftRadius: Math.round(w * 0.52), borderBottomRightRadius: Math.round(w * 0.52) }
          : variant === 2
            ? { width: Math.round(w * 1.08), height: Math.round(h * 0.86), borderRadius: Math.round(w * 0.54) }
            : variant === 3
              ? { width: w, height: h, borderRadius: Math.round(w * 0.28) }
              : variant === 4
                ? { width: w, height: h, borderTopLeftRadius: Math.round(w * 0.44), borderTopRightRadius: Math.round(w * 0.44), borderBottomLeftRadius: 8, borderBottomRightRadius: 8 }
                : { width: Math.round(w * 0.8), height: Math.round(w * 0.8), borderRadius: 5, transform: [{ rotate: '45deg' }] };

    return (
      <View style={{ width: Math.round(w * 1.15), height: h, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <View
          style={{
            ...boxStyle,
            backgroundColor: theme.primary,
            borderWidth: 2,
            borderColor: theme.trim,
            overflow: 'hidden',
            alignItems: 'center',
            justifyContent: 'center',
            shadowColor: '#000000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.4,
            shadowRadius: 3,
            elevation: 3,
          }}
        >
          {(hVal % 3 === 0) && (
            <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, flexDirection: 'row' }}>
              <View style={{ flex: 1, backgroundColor: theme.primary }} />
              <View style={{ flex: 1, backgroundColor: theme.secondary }} />
              <View style={{ flex: 1, backgroundColor: theme.primary }} />
              <View style={{ flex: 1, backgroundColor: theme.secondary }} />
            </View>
          )}
          {(hVal % 3 === 1) && (
            <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, flexDirection: 'row' }}>
              <View style={{ flex: 1, backgroundColor: theme.primary }} />
              <View style={{ flex: 1, backgroundColor: theme.secondary }} />
            </View>
          )}
          {(hVal % 3 === 2) && (
            <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: Math.max(7, Math.round(h * 0.3)), backgroundColor: theme.secondary }} />
          )}

          <View
            style={{
              transform: variant === 5 ? [{ rotate: '-45deg' }] : undefined,
              backgroundColor: bothLight ? 'rgba(255,255,255,0.86)' : 'rgba(11,17,32,0.75)',
              borderWidth: 1,
              borderColor: theme.secondary,
              borderRadius: 4,
              paddingHorizontal: 3,
              paddingVertical: 0.5,
            }}
          >
            <Text
              numberOfLines={1}
              style={{
                color: bothLight ? '#0B1120' : '#FFFFFF',
                fontSize: code.length >= 4 ? Math.max(7.5, Math.round(w * 0.18)) : Math.max(8.5, Math.round(w * 0.22)),
                fontWeight: '900',
                letterSpacing: 0.3,
              }}
            >
              {code}
            </Text>
          </View>
        </View>
      </View>
    );
  }

  const isLightHex = (hex: string) => {
    const clean = hex.replace('#', '').trim();
    if (clean.length !== 6) return false;
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance > 0.62;
  };

  const isCircle = ['c01_round_classic', 'c02_round_double_ring', 'c03_round_split_v', 'c04_round_split_h', 'c05_round_stripes_v', 'c06_round_stripes_h', 'c29_medallion_belt'].includes(theme.styleId);
  const isEllipse = ['c12_ellipse_classic', 'c13_ellipse_split', 'c14_ellipse_frame', 'c15_ellipse_stripes'].includes(theme.styleId);
  const isDiamond = ['c16_diamond_square', 'c17_diamond_split', 'c18_diamond_frame'].includes(theme.styleId);
  const isPennant = ['c19_pennant_flag', 'c20_pennant_dual', 'c21_pennant_stripes'].includes(theme.styleId);
  const isTriangle = ['c22_triangle_down', 'c23_triangle_up', 'c24_triangle_split'].includes(theme.styleId);
  const isHexagon = ['c25_hexagon_badge', 'c26_hexagon_split'].includes(theme.styleId);
  const isOctagon = theme.styleId === 'c27_octagon_badge';
  const isArch = theme.styleId === 'c28_arch_crest';

  const outerShape = (() => {
    if (isCircle) return { borderRadius: Math.round(w * 0.5) };
    if (isEllipse) return { width: Math.round(w * 1.12), height: Math.round(h * 0.86), borderRadius: Math.round(w * 0.56) };
    if (isDiamond) return { width: Math.round(w * 0.82), height: Math.round(w * 0.82), borderRadius: 6, transform: [{ rotate: '45deg' }] };
    if (isPennant) return { borderTopLeftRadius: 6, borderTopRightRadius: 6, borderBottomLeftRadius: Math.round(w * 0.45), borderBottomRightRadius: Math.round(w * 0.45) };
    if (isTriangle) return { borderTopLeftRadius: 8, borderTopRightRadius: 8, borderBottomLeftRadius: Math.round(w * 0.6), borderBottomRightRadius: Math.round(w * 0.6) };
    if (isHexagon || isOctagon) return { borderRadius: Math.round(w * 0.28) };
    if (isArch) return { borderTopLeftRadius: Math.round(w * 0.45), borderTopRightRadius: Math.round(w * 0.45), borderBottomLeftRadius: 8, borderBottomRightRadius: 8 };
    return {
      borderTopLeftRadius: Math.round(w * 0.14),
      borderTopRightRadius: Math.round(w * 0.14),
      borderBottomLeftRadius: Math.round(w * 0.52),
      borderBottomRightRadius: Math.round(w * 0.52),
    };
  })();

  const primaryLight = isLightHex(theme.primary);
  const secondaryLight = isLightHex(theme.secondary);
  const useDarkText = primaryLight && secondaryLight;
  const pillBg = useDarkText ? 'rgba(255,255,255,0.82)' : 'rgba(11,17,32,0.72)';
  const pillBorder = theme.trim;

  const renderShapePattern = () => {
    switch (theme.styleId) {
      case 'c03_round_split_v':
      case 'c09_flat_shield_split':
      case 'c13_ellipse_split':
      case 'c17_diamond_split':
      case 'c24_triangle_split':
      case 'c26_hexagon_split':
        return (
          <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, flexDirection: 'row' }}>
            <View style={{ flex: 1, backgroundColor: theme.primary }} />
            <View style={{ flex: 1, backgroundColor: theme.secondary }} />
          </View>
        );
      case 'c04_round_split_h':
        return (
          <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 }}>
            <View style={{ flex: 1, backgroundColor: theme.primary }} />
            <View style={{ flex: 1, backgroundColor: theme.secondary }} />
          </View>
        );
      case 'c05_round_stripes_v':
      case 'c10_flat_shield_stripes':
      case 'c15_ellipse_stripes':
      case 'c21_pennant_stripes':
        return (
          <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, flexDirection: 'row' }}>
            <View style={{ flex: 1, backgroundColor: theme.primary }} />
            <View style={{ flex: 1, backgroundColor: theme.secondary }} />
            <View style={{ flex: 1, backgroundColor: theme.primary }} />
            <View style={{ flex: 1, backgroundColor: theme.secondary }} />
          </View>
        );
      case 'c06_round_stripes_h':
        return (
          <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 }}>
            <View style={{ flex: 1, backgroundColor: theme.primary }} />
            <View style={{ flex: 1, backgroundColor: theme.secondary }} />
            <View style={{ flex: 1, backgroundColor: theme.primary }} />
          </View>
        );
      case 'c11_flat_shield_top_band':
        return (
          <>
            <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: theme.primary }} />
            <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: Math.max(6, Math.round(h * 0.28)), backgroundColor: theme.secondary }} />
          </>
        );
      case 'c29_medallion_belt':
        return (
          <>
            <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: theme.primary }} />
            <View style={{ position: 'absolute', top: Math.round(h * 0.28), bottom: Math.round(h * 0.28), left: 0, right: 0, backgroundColor: theme.secondary }} />
          </>
        );
      case 'c30_pillar_emblem':
        return (
          <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, flexDirection: 'row' }}>
            <View style={{ flex: 1, backgroundColor: theme.primary }} />
            <View style={{ flex: 1.25, backgroundColor: theme.secondary }} />
            <View style={{ flex: 1, backgroundColor: theme.primary }} />
          </View>
        );
      case 'c02_round_double_ring':
      case 'c08_flat_shield_frame':
      case 'c14_ellipse_frame':
      case 'c18_diamond_frame':
        return (
          <>
            <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: theme.primary }} />
            <View
              style={{
                position: 'absolute',
                top: 3,
                bottom: 3,
                left: 3,
                right: 3,
                borderWidth: 1.75,
                borderColor: theme.secondary,
                borderRadius: isCircle || isEllipse ? 999 : 6,
              }}
            />
          </>
        );
      case 'c20_pennant_dual':
      case 'c22_triangle_down':
      case 'c23_triangle_up':
      case 'c25_hexagon_badge':
      case 'c27_octagon_badge':
      case 'c28_arch_crest':
        return (
          <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, flexDirection: 'row' }}>
            <View style={{ flex: 1, backgroundColor: theme.primary }} />
            <View style={{ flex: 1, backgroundColor: theme.secondary }} />
          </View>
        );
      default:
        return (
          <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: theme.primary }} />
        );
    }
  };

  return (
    <View style={{ width: Math.round(w * 1.15), height: h, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
      <View
        style={{
          width: w,
          height: h,
          ...outerShape,
          borderWidth: 2,
          borderColor: theme.trim,
          overflow: 'hidden',
          alignItems: 'center',
          justifyContent: 'center',
          shadowColor: '#000000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.4,
          shadowRadius: 3,
          elevation: 3,
        }}
      >
        {renderShapePattern()}
        <View
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: '38%',
            backgroundColor: 'rgba(255,255,255,0.14)',
          }}
        />
        <View
          style={{
            transform: isDiamond ? [{ rotate: '-45deg' }] : undefined,
            backgroundColor: pillBg,
            borderWidth: 1,
            borderColor: pillBorder,
            borderRadius: 5,
            paddingHorizontal: w >= 36 ? 4 : 3,
            paddingVertical: 1,
          }}
        >
          <Text
            numberOfLines={1}
            style={{
              color: useDarkText ? '#0B1120' : '#FFFFFF',
              fontSize:
                code.length >= 4
                  ? Math.max(7.5, Math.round(w * 0.19))
                  : code.length === 3
                    ? Math.max(8.5, Math.round(w * 0.23))
                    : Math.max(10, Math.round(w * 0.28)),
              fontWeight: '900',
              letterSpacing: 0.4,
            }}
          >
            {code}
          </Text>
        </View>
      </View>
    </View>
  );
}
        // ---------- GELİŞİM VE TEKNİK EKİP ETKİSİ ----------
function getTrainingMeta(focus?: TrainingFocus) {
  return TRAINING_PROGRAMS.find((t) => t.focus === (focus || 'Dengeli')) || TRAINING_PROGRAMS[0];
}

function weeklyDevGain(
  p: Player,
  onLoanOut = false,
  staff?: Partial<Record<CoachRole, StaffCoach>>,
  trainingFocus?: TrainingFocus,
  trainingFacilityLevel = 1
): number {
  const pot = p.pot ?? (p.age <= 22 ? clamp(p.rating + 6, p.rating, 88) : p.rating);
  if (p.rating >= pot || p.age >= 31) return 0;

  let ageMult = 0.25;
  if (p.age <= 18) ageMult = 1.05;
  else if (p.age <= 20) ageMult = 0.9;
  else if (p.age <= 22) ageMult = 0.72;
  else if (p.age <= 25) ageMult = 0.45;
  else if (p.age <= 28) ageMult = 0.28;

  const gap = Math.max(0, pot - p.rating);
  const gapMult = clamp(0.3 + gap * 0.06, 0.3, 1.0);
  const formMult = clamp(0.75 + (p.form - 5) * 0.06, 0.65, 1.15);
  const loanMult = onLoanOut ? 1.35 : p.loanStatus === 'loaned_in' ? 1.1 : 1.0;

  const youthStars = staff?.youth?.stars || 0;
  const gkStars = p.pos === 'KL' ? (staff?.gk?.stars || 0) : 0;
  const facBonus = Math.max(0, trainingFacilityLevel - 1) * 0.06;
  const staffMult = 1 + (p.age <= 23 ? youthStars * 0.07 : youthStars * 0.02) + gkStars * 0.06 + facBonus;

  const tr = getTrainingMeta(trainingFocus);
  let posFocusMult = tr.devMult;
  if (tr.focus === 'Hücum' && (p.pos === 'ST' || p.pos === 'OO' || p.pos === 'SĞK' || p.pos === 'SLK')) {
    posFocusMult += 0.14;
  } else if (tr.focus === 'Savunma' && (p.pos === 'KL' || p.pos === 'STP' || p.pos === 'SĞB' || p.pos === 'SLB' || p.pos === 'ÖL')) {
    posFocusMult += 0.14;
  }

  const raw = 2.1 * ageMult * gapMult * formMult * loanMult * staffMult * posFocusMult;
  return +clamp(raw, 0.2, 5.5).toFixed(2);
}

function applyBalancedGrowth(p: Player, gain: number): { player: Player; leveled: boolean } {
  if (gain <= 0) return { player: p, leveled: false };
  const pot = p.pot ?? (p.age <= 22 ? clamp(p.rating + 6, p.rating, 88) : p.rating);
  if (p.rating >= pot) {
    return { player: { ...p, devProgress: 0 }, leveled: false };
  }
  let prog = (p.devProgress ?? 0) + gain;
  let rating = p.rating;
  let leveled = false;

  if (prog >= 100 && rating < pot) {
    rating += 1;
    prog = +(prog - 100).toFixed(2);
    leveled = true;
  }
  if (rating >= pot) prog = 0;

  return {
    player: {
      ...p,
      rating,
      devProgress: +clamp(prog, 0, 99.9).toFixed(2),
      val: leveled ? valueOf(rating, p.age) : p.val,
    },
    leveled,
  };
}

const eff = (p: Player) => p.rating + (p.form - 5) * 0.8 + (p.morale - 70) * 0.05;
const isAvailable = (p?: Player) => !!p && p.inj === 0 && p.susp === 0 && p.loanStatus !== 'loaned_out';
const onYellowEdge = (p: Player) => p.yellows > 0 && p.yellows % 4 === 3;

const SEC_POS_MAP: Record<Pos, Pos[]> = {
  KL: [],
  STP: ['ÖL', 'SĞB', 'SLB'],
  SĞB: ['STP', 'SĞK', 'SLB'],
  SLB: ['STP', 'SLK', 'SĞB'],
  ÖL: ['MO', 'STP'],
  MO: ['ÖL', 'OO'],
  OO: ['MO', 'SĞK', 'SLK', 'ST'],
  SĞK: ['SLK', 'OO', 'ST', 'SĞB'],
  SLK: ['SĞK', 'OO', 'ST', 'SLB'],
  ST: ['SĞK', 'SLK', 'OO'],
};

function pickPos2(pos: Pos): Pos | null {
  const cands = SEC_POS_MAP[pos] || [];
  if (!cands.length || Math.random() > 0.65) return null;
  return pick(cands);
}

function fitPenalty(p: Player, slotPos: Pos): number {
  if (p.pos === slotPos) return 0;
  if (p.pos2 === slotPos) return 3;
  if (slotPos === 'KL' || p.pos === 'KL') return 25;
  return 10;
}

type SlotFit = { slotPos: Pos; player: Player | null; fit: 'main' | 'sec' | 'out' | 'empty' };

function assignSlots(players: Player[], formation: string): SlotFit[] {
  const def = FORMATIONS[formation] || FORMATIONS['4-2-3-1'];
  const slotList = def.rows.flat();
  const out: SlotFit[] = slotList.map((slotPos) => ({ slotPos, player: null, fit: 'empty' }));
  const sorted = [...players].sort((a, b) => eff(b) - eff(a));
  const used = new Set<string>();

  const runPass = (fit: 'main' | 'sec' | 'out', matcher: (p: Player, sp: Pos) => boolean) => {
    out.forEach((slot) => {
      if (slot.player) return;
      const cand = sorted.find((p) => !used.has(p.id) && matcher(p, slot.slotPos));
      if (cand) {
        slot.player = cand;
        slot.fit = fit;
        used.add(cand.id);
      }
    });
  };

  runPass('main', (p, sp) => p.pos === sp);
  runPass('sec', (p, sp) => p.pos2 === sp);
  runPass('out', (p, sp) => (sp === 'KL' ? true : p.pos !== 'KL'));
  runPass('out', () => true);

  return out;
}

const mkPlayer = (
  id: string,
  pos: Pos,
  rating: number,
  age: number,
  pot?: number,
  contract?: number,
  customName?: string,
  customHeight?: number,
  customWeight?: number,
  customPos2?: Pos | null,
  customFoot?: Foot | null,
  customNationKey?: string | null
): Player => {
  const safePos: Pos = POS.includes(pos) ? pos : 'MO';
  const phys = generatePhysicals(safePos, customName ? `${customName}-${id}` : undefined);
  const height = typeof customHeight === 'number' && customHeight > 140 ? customHeight : phys.height;
  const weight = typeof customWeight === 'number' && customWeight > 45 ? customWeight : phys.weight;
  const foot: Foot = customFoot ?? phys.foot;
  const pos2 = customPos2 !== undefined ? customPos2 : pickPos2(safePos);
  const nationKey = customNationKey && customNationKey.trim().length > 0
    ? customNationKey.trim()
    : defaultNationForSeed(customName ? `${customName}-${id}` : id);
  return {
    id,
    name: customName ?? `${pick(FIRST)} ${pick(LAST)}`,
    pos: safePos, pos2, rating, age, height, weight, foot, nationKey,
    form: 5, morale: 70, inj: 0, val: valueOf(rating, age),
    goals: 0, assists: 0, apps: 0,
    euGoals: 0, euAssists: 0, euApps: 0,
    cupGoals: 0, cupAssists: 0, cupApps: 0,
    cGoals: 0, cAssists: 0, cApps: 0,
    intlApps: 0, intlGoals: 0, intlAssists: 0, intlMins: 0,
    wage: wageOf(rating),
    contract: contract ?? rnd(1, 4),
    yellows: 0, reds: 0, susp: 0,
    pot: pot ?? (age <= 22 ? clamp(rating + rnd(3, 12), rating, 94) : undefined),
    devProgress: rnd(5, 35),
    forSale: false, forLoan: false, loanStatus: 'none',
  };
};

function rollAcademyPot(level: number, currentSlotIndex: number, rating: number): number {
  const lvl = clamp(level, 1, 5);
  if (lvl === 5) {
    if (currentSlotIndex < 2) return clamp(rnd(90, 95), rating + 6, 96);
    if (currentSlotIndex < 4) return clamp(rnd(85, 89), rating + 5, 90);
    if (currentSlotIndex < 8) return clamp(rnd(80, 84), rating + 4, 85);
    return clamp(rnd(72, 79), rating + 2, 80);
  }
  if (lvl === 4) {
    if (currentSlotIndex < 2) return clamp(rnd(85, 89), rating + 5, 90);
    if (currentSlotIndex < 5) return clamp(rnd(79, 84), rating + 4, 85);
    return clamp(rnd(70, 78), rating + 2, 79);
  }
  if (lvl === 3) {
    if (currentSlotIndex < 2) return clamp(rnd(79, 83), rating + 4, 84);
    return clamp(rnd(68, 77), rating + 2, 78);
  }
  if (lvl === 2) {
    if (currentSlotIndex < 2) return clamp(rnd(74, 78), rating + 3, 79);
    return clamp(rnd(65, 73), rating + 2, 74);
  }
  return clamp(rnd(63, 72), rating + 2, 73);
}

function mkYouth(level: number, clubRating: number, youthCoachStars = 0, existingCount = 0): Player {
  const pos = pick<Pos>(POS);
  const age = rnd(16, 19);
  const baseR = Math.round(clubRating * 0.66 + level * 2.2 + youthCoachStars * 0.7 + rnd(-4, 4));
  const rating = clamp(baseR, 45, 72);
  const pot = rollAcademyPot(level, existingCount, rating);
  const phys = generatePhysicals(pos);
  const yId = `y-${uid()}`;
  return {
    id: yId,
    name: `${pick(FIRST)} ${pick(LAST)}`,
    pos, pos2: pickPos2(pos), rating, age, pot,
    height: phys.height, weight: phys.weight, foot: phys.foot, nationKey: defaultNationForSeed(yId),
    form: 5, morale: 80, inj: 0, val: valueOf(rating, age),
    goals: 0, assists: 0, apps: 0,
    euGoals: 0, euAssists: 0, euApps: 0,
    cupGoals: 0, cupAssists: 0, cupApps: 0,
    cGoals: 0, cAssists: 0, cApps: 0,
    intlApps: 0, intlGoals: 0, intlAssists: 0, intlMins: 0,
    wage: wageOf(rating), contract: 3,
    yellows: 0, reds: 0, susp: 0,
    devProgress: rnd(10, 40),
    forSale: false, forLoan: false, loanStatus: 'none',
  };
}

function generateInitialAcademySquad(level: number, clubRating: number, youthCoachStars = 0): Player[] {
  const list: Player[] = [];
  for (let i = 0; i < ACADEMY_CAPACITY; i++) {
    list.push(mkYouth(level, clubRating, youthCoachStars, i));
  }
  return list;
}

function buildXI(players: Player[], f: string, keep: string[] = []): string[] {
  const byId = new Map<string, Player>();
  players.forEach((p) => byId.set(p.id, p));

  const out = keep
    .filter((id, idx) => keep.indexOf(id) === idx && isAvailable(byId.get(id)))
    .slice(0, 11);

  const assigned = assignSlots(out.map((id) => byId.get(id)!), f);
  const openSlots = assigned.filter((sl) => !sl.player).map((sl) => sl.slotPos);
  const filled = new Array<boolean>(openSlots.length).fill(false);

  const fillPass = (matcher: (p: Player, slotPos: Pos) => boolean) => {
    openSlots.forEach((slotPos, idx) => {
      if (filled[idx]) return;
      const cand = players
        .filter((p) => isAvailable(p) && !out.includes(p.id) && matcher(p, slotPos))
        .sort((a, b) => eff(b) - eff(a))[0];
      if (cand) {
        out.push(cand.id);
        filled[idx] = true;
      }
    });
  };

  fillPass((p, sp) => p.pos === sp);
  fillPass((p, sp) => p.pos2 === sp);
  fillPass((p, sp) => (sp === 'KL' ? true : p.pos !== 'KL'));
  fillPass(() => true);

  return out;
}

// ---------- KADRO LİSTELERİ ----------
const EXTRA_SQUADS: Record<string, RealPlayerSeed[]> = {};
const REAL_SQUADS: Record<string, RealPlayerSeed[]> = {};

const getCustomSquadSeeds = (teamName: string): RealPlayerSeed[] | undefined => {
  const extra = EXTRA_SQUADS?.[teamName];
  if (extra && extra.length > 0) return extra;
  const real = REAL_SQUADS?.[teamName];
  if (real && real.length > 0) return real;
  return undefined;
};

// ---------- GOOGLE DRIVE'DAN KADRO ÇEKME ----------
// Drive'daki kadrolar dosyasının (ya da .txt dosyalarını içeren klasörün) paylaşım linki.
// Dosya/klasör "Bağlantıya sahip olan herkes görüntüleyebilir" olarak paylaşılmalıdır.
// Link boşsa veya internet yoksa son indirilen kadrolar (önbellek) kullanılır.
// Ahmet'in Drive hesabındaki "Kadrolar" klasörü (Kadro_01 ... Kadro_25 .txt dosyaları)
const SQUADS_DRIVE_LINK = 'https://drive.google.com/drive/folders/1_IW9yqt0G66iB-Sv9UI94CgghKIWTWta';
const SQUADS_CACHE_KEY = 'futbol-menajer-squads-cache-v2';

function driveIdFromLink(link: string): { id: string; folder: boolean } | null {
  const l = (link || '').trim();
  if (!l) return null;
  const folder = /\/folders\//.test(l);
  const m = l.match(/\/(?:file\/d|folders)\/([a-zA-Z0-9_-]{10,})/) || l.match(/[?&]id=([a-zA-Z0-9_-]{10,})/);
  if (m) return { id: m[1], folder };
  if (/^[a-zA-Z0-9_-]{20,}$/.test(l)) return { id: l, folder: false };
  return null;
}

// Kadro dosyası formatı: 'Takım Adı': [ ['Oyuncu', 'MO', 80, 25, 180, 75, 'OO', 84, 'Sol', 'Türkiye'], ... ],
// JSON formatı da desteklenir: { "Takım Adı": [[...], ...] }
function parseSquadText(text: string): Record<string, RealPlayerSeed[]> {
  const out: Record<string, RealPlayerSeed[]> = {};
  let i = 0;
  const n = text.length;
  const skip = () => {
    while (i < n) {
      const ch = text[i];
      if (ch === '/' && text[i + 1] === '/') { while (i < n && text[i] !== '\n') i++; continue; }
      if (ch === '/' && text[i + 1] === '*') { const e = text.indexOf('*/', i + 2); i = e < 0 ? n : e + 2; continue; }
      if (ch === ' ' || ch === '\n' || ch === '\r' || ch === '\t' || ch === ',' || ch === ';') { i++; continue; }
      break;
    }
  };
  const readStr = (): string => {
    const q = text[i++];
    let r = '';
    while (i < n && text[i] !== q) {
      if (text[i] === '\\' && i + 1 < n) { r += text[i + 1]; i += 2; continue; }
      r += text[i++];
    }
    i++;
    return r;
  };
  const readVal = (): any => {
    skip();
    const ch = text[i];
    if (ch === "'" || ch === '"') return readStr();
    if (ch === '[') {
      i++;
      const arr: any[] = [];
      for (;;) {
        skip();
        if (i >= n) break;
        if (text[i] === ']') { i++; break; }
        arr.push(readVal());
      }
      return arr;
    }
    const m = text.slice(i, i + 40).match(/^(-?\d+(?:\.\d+)?|null|undefined|true|false)/);
    if (m) {
      i += m[1].length;
      if (m[1] === 'null') return null;
      if (m[1] === 'undefined') return undefined;
      if (m[1] === 'true') return true;
      if (m[1] === 'false') return false;
      return Number(m[1]);
    }
    i++;
    return undefined;
  };
  while (i < n) {
    skip();
    if (i >= n) break;
    const ch = text[i];
    if (ch === "'" || ch === '"') {
      const key = readStr();
      skip();
      if (text[i] === ':') {
        i++;
        skip();
        if (text[i] === '[') {
          const val = readVal();
          if (Array.isArray(val)) {
            const rows = val.filter(
              (r: any) => Array.isArray(r) && typeof r[0] === 'string' && typeof r[1] === 'string' && typeof r[2] === 'number' && typeof r[3] === 'number'
            ) as RealPlayerSeed[];
            if (rows.length >= 11) out[key] = rows;
          }
        }
      }
      continue;
    }
    i++;
  }
  return out;
}

async function fetchTextWithTimeout(url: string, ms = 8000): Promise<{ ok: boolean; text: string } | null> {
  const ctrl: any = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = setTimeout(() => { try { ctrl?.abort(); } catch (e) {} }, ms);
  try {
    const res = await fetch(url, ctrl ? { signal: ctrl.signal } : undefined);
    const text = await res.text();
    return { ok: !!res.ok, text };
  } catch (e) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchDriveText(id: string): Promise<string | null> {
  const urls = [
    `https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t`,
    `https://drive.google.com/uc?export=download&id=${id}`,
  ];
  for (const u of urls) {
    const r = await fetchTextWithTimeout(u, 8000);
    if (r && r.ok && r.text && !/^\s*<(!doctype|html)/i.test(r.text)) return r.text;
  }
  return null;
}

async function fetchDriveSquads(
  link: string,
  sink: Record<string, RealPlayerSeed[]>,
  onProgress?: () => void
): Promise<void> {
  const ref = driveIdFromLink(link);
  if (!ref) return;
  let fileIds: string[] = [ref.id];
  if (ref.folder) {
    fileIds = [];
    for (let attempt = 0; attempt < 2 && fileIds.length === 0; attempt++) {
      const r = await fetchTextWithTimeout(`https://drive.google.com/embeddedfolderview?id=${ref.id}`, 8000);
      if (r && r.text) {
        const ids: string[] = [];
        for (const m of Array.from(r.text.matchAll(/\/file\/d\/([a-zA-Z0-9_-]{10,})/g))) ids.push(m[1]);
        for (const m of Array.from(r.text.matchAll(/id="entry-([a-zA-Z0-9_-]{10,})"/g))) ids.push(m[1]);
        fileIds = Array.from(new Set(ids));
      }
    }
  }
  // Dosyalar 6'şar 6'şar paralel indirilir; her parça bitince oyundaki kadrolara hemen eklenir.
  const CHUNK = 6;
  for (let k = 0; k < fileIds.length; k += CHUNK) {
    const batch = fileIds.slice(k, k + CHUNK);
    const texts = await Promise.all(batch.map((fid) => fetchDriveText(fid)));
    for (const txt of texts) {
      if (txt) {
        try { Object.assign(sink, parseSquadText(txt)); } catch (e) {}
      }
    }
    if (onProgress) onProgress();
  }
}

let REMOTE_SQUADS_READY = false;
let SQUADS_SYNC_PROMISE: Promise<number> | null = null;

async function runSquadSync(): Promise<number> {
  // 1) Önbellekteki kadrolar anında oyuna alınır (internet yoksa da oyun çalışsın).
  let cache: Record<string, RealPlayerSeed[]> = {};
  try {
    const cached = await AsyncStorage.getItem(SQUADS_CACHE_KEY);
    if (cached) cache = JSON.parse(cached) || {};
  } catch (e) {}
  Object.assign(REAL_SQUADS, cache);

  // 2) Drive'dan güncel kadrolar çekilir; her parça geldikçe oyundaki kadrolara eklenir.
  const fresh: Record<string, RealPlayerSeed[]> = {};
  if (SQUADS_DRIVE_LINK) {
    try {
      await fetchDriveSquads(SQUADS_DRIVE_LINK, fresh, () => { Object.assign(REAL_SQUADS, fresh); });
    } catch (e) {}
  }
  const freshCount = Object.keys(fresh).length;
  if (freshCount > 0) {
    Object.assign(REAL_SQUADS, fresh);
    // 3) Önbellek yalnızca makul boyuttaysa yazılır (Android AsyncStorage toplam sınırı kayıt slotlarını etkilemesin).
    try {
      const merged = { ...cache, ...fresh };
      const json = JSON.stringify(merged);
      if (json.length < 1500000) await AsyncStorage.setItem(SQUADS_CACHE_KEY, json);
    } catch (e) {}
    REMOTE_SQUADS_READY = true;
  }
  return Object.keys(REAL_SQUADS).length;
}

// Yeni kariyerde çağrılır: en fazla maxWaitMs bekler; süre dolarsa indirme arka planda sürer,
// takım seçilene kadar gelen kadrolar oyuna eklenmeye devam eder.
async function ensureRemoteSquads(maxWaitMs = 20000): Promise<number> {
  if (REMOTE_SQUADS_READY) return Object.keys(REAL_SQUADS).length;
  if (!SQUADS_SYNC_PROMISE) {
    SQUADS_SYNC_PROMISE = runSquadSync().finally(() => { SQUADS_SYNC_PROMISE = null; });
  }
  await Promise.race([
    SQUADS_SYNC_PROMISE,
    new Promise<void>((resolve) => setTimeout(() => resolve(), maxWaitMs)),
  ]);
  return Object.keys(REAL_SQUADS).length;
}

// ---------- GERÇEKÇİ TAKIM SEZON HEDEFİ & KOVULMA DEĞERLENDİRME MOTORU ----------
function computeTeamSeasonTarget(league: League, seed: TeamSeed, quota: QuotaEntry): SeasonTargetSpec {
  const sortedByRating = [...league.teams].sort((a, b) => b.rating - a.rating);
  const rankByStrength = Math.max(1, sortedByRating.findIndex((x) => x.name === seed.name) + 1);
  const totalTeams = Math.max(1, league.teams.length);
  const maxRating = sortedByRating[0]?.rating ?? 85;
  const euroTotal = quota.ucl + quota.uel + quota.uecl;

  if (league.isSecondDiv) {
    const directCount = 3; // ilk 3 üst lige yükselir
    const playoffCount = Math.min(totalTeams - directCount, directCount + 2);
    if (rankByStrength <= directCount || seed.rating >= maxRating - 1) {
      return {
        category: 'promotion',
        variant: 'direct_promo',
        labelTr: `İlk ${directCount} İçinde Bitirip Doğrudan Üst Lige Çıkmak`,
        labelEn: `Finish Top ${directCount} for Direct Promotion`,
        targetRank: directCount,
      };
    }
    if (rankByStrength <= playoffCount) {
      return {
        category: 'top_half',
        variant: 'promo_push',
        labelTr: `İlk ${playoffCount} İçinde Yer Alıp Yükselme Hattını Zorlamak`,
        labelEn: `Finish Top ${playoffCount} in Promotion Contention`,
        targetRank: playoffCount,
      };
    }
    const safeRank = Math.max(playoffCount + 1, totalTeams - league.rel - 1);
    return {
      category: 'survival',
      variant: 'div2_survival',
      labelTr: 'Küme Düşme Hattından Uzak Kalmak',
      labelEn: 'Stay Clear of the Relegation Zone',
      targetRank: safeRank,
    };
  }

  const titleContenders = Math.min(3, Math.max(2, quota.ucl > 0 ? Math.min(3, quota.ucl) : 2));
  if (rankByStrength <= titleContenders || seed.rating >= maxRating - 2) {
    return {
      category: 'title',
      variant: 'title',
      labelTr: 'Şampiyonluk Yarışında Yer Almak ve Kupada İlerlemek',
      labelEn: 'Challenge for the Title & Progress in Cup',
      targetRank: Math.min(2, titleContenders),
      minCupStage: 'Yarı Final',
    };
  }

  if (euroTotal > 0 && rankByStrength <= Math.min(totalTeams - 2, euroTotal + 1)) {
    const euroTarget = Math.min(euroTotal + 1, Math.max(3, rankByStrength + 1));
    return {
      category: 'euro',
      variant: 'euro',
      labelTr: `Avrupa Kupaları Potasını Zorlamak (İlk ${euroTarget})`,
      labelEn: `Push for European Qualification (Top ${euroTarget})`,
      targetRank: euroTarget,
    };
  }

  const upperMidCutoff = Math.max(euroTotal + 2, Math.floor(totalTeams * 0.55));
  if (rankByStrength <= upperMidCutoff) {
    const midTarget = Math.max(4, Math.min(Math.floor(totalTeams * 0.5), rankByStrength + 2));
    return {
      category: 'top_half',
      variant: 'top_half',
      labelTr: `İlk ${midTarget} İçinde İstikrarlı Bir Sezon Geçirmek`,
      labelEn: `Finish Top ${midTarget} with Steady Form`,
      targetRank: midTarget,
    };
  }

  const survivalTarget = Math.max(1, totalTeams - league.rel - 1);
  return {
    category: 'survival',
    variant: 'survival',
    labelTr: 'Ligde Kalıcı Olmak ve Düşme Hattından Kaçınmak',
    labelEn: 'Avoid Relegation & Secure Top-Flight Status',
    targetRank: survivalTarget,
  };
}

function formatBoardGoalForTeam(league: League, seed: TeamSeed, quota: QuotaEntry, lang: LangCode = 'tr'): string {
  const spec = computeTeamSeasonTarget(league, seed, quota);
  return `${tSeasonTargetLabel(lang, spec)} (#${spec.targetRank})`;
}


// ---------- KARİYER BAŞI YÖNETİM BEKLENTİLERİ ----------
type BoardExpectItem = { icon: string; title: string; detail: string; level: 'must' | 'target' | 'bonus' };

function computeBoardExpectations(league: League, seed: TeamSeed, quota: QuotaEntry, lang: LangCode = 'tr'): BoardExpectItem[] {
  const tr = lang === 'tr';
  const spec = computeTeamSeasonTarget(league, seed, quota);
  const sorted = [...league.teams].sort((a, b) => b.rating - a.rating);
  const strengthRank = Math.max(1, sorted.findIndex((x) => x.name === seed.name) + 1);
  const items: BoardExpectItem[] = [];

  items.push({
    icon: '🏆',
    title: tr ? 'Lig hedefi' : 'League target',
    detail: `${tSeasonTargetLabel(lang, spec)} (#${spec.targetRank})`,
    level: 'must',
  });

  if (!league.isSecondDiv) {
    let cupStage: string | null = null;
    if (spec.category === 'title') cupStage = strengthRank === 1 ? 'Final' : 'Yarı Final';
    else if (spec.category === 'euro') cupStage = 'Çeyrek Final';
    else if (spec.category === 'top_half') cupStage = 'Son 16';
    const stageEn: Record<string, string> = { 'Final': 'the Final', 'Yarı Final': 'the Semi-final', 'Çeyrek Final': 'the Quarter-final', 'Son 16': 'the Round of 16' };
    const stageTr: Record<string, string> = { 'Final': 'finaline', 'Yarı Final': 'yarı finaline', 'Çeyrek Final': 'çeyrek finaline', 'Son 16': 'son 16 turuna' };
    items.push({
      icon: '🥇',
      title: tr ? 'Federasyon Kupası' : 'Domestic Cup',
      detail: cupStage
        ? (tr ? `Kupada ${stageTr[cupStage]} ulaşmak` : `Reach ${stageEn[cupStage]} of the cup`)
        : (tr ? 'Kupa baskısı yok; sürpriz bir yürüyüş bonus sayılır' : 'No cup pressure; a surprise run is a bonus'),
      level: cupStage ? (cupStage === 'Final' ? 'must' : 'target') : 'bonus',
    });
  }

  const cup = fixedSeason1CupForTeam(seed.name);
  if (cup) {
    let stage: string;
    if (cup === 'UCL') stage = strengthRank === 1 ? 'Final' : strengthRank <= 3 ? 'Yarı Final' : 'Son 16';
    else if (cup === 'UEL') stage = strengthRank <= 2 ? 'Yarı Final' : 'Çeyrek Final';
    else stage = strengthRank <= 2 ? 'Çeyrek Final' : 'Son 16';
    const cupName = cup === 'UCL' ? (tr ? 'Şampiyonlar Ligi' : 'Champions League') : cup === 'UEL' ? (tr ? 'Avrupa Ligi' : 'Europa League') : (tr ? 'Konferans Ligi' : 'Conference League');
    const stageEn: Record<string, string> = { 'Final': 'the Final', 'Yarı Final': 'the Semi-final', 'Çeyrek Final': 'the Quarter-final', 'Son 16': 'the Round of 16' };
    const stageTr: Record<string, string> = { 'Final': 'finaline', 'Yarı Final': 'yarı finaline', 'Çeyrek Final': 'çeyrek finaline', 'Son 16': 'son 16 turuna' };
    items.push({
      icon: '🌍',
      title: tr ? 'Avrupa Kupası' : 'European Cup',
      detail: tr ? `${cupName}'nde ${stageTr[stage]} ulaşmak` : `Reach ${stageEn[stage]} in the ${cupName}`,
      level: stage === 'Final' ? 'must' : 'target',
    });
  }

  const startBudget = Math.max(3, Math.round(Math.pow(Math.max(1, seed.rating - 55), 2) / 6));
  items.push({
    icon: '💶',
    title: tr ? 'Mali disiplin' : 'Financial discipline',
    detail: tr
      ? `Başlangıç bütçesi ${startBudget} M. Bütçeyi eksiye sürükleme; kurul -4 M altına inen harcama taleplerini reddeder`
      : `Starting budget ${startBudget} M. Do not run into the red; the board rejects spending that takes the budget below -4 M`,
    level: 'must',
  });

  items.push({
    icon: '🤝',
    title: tr ? 'Yönetim güveni' : 'Board trust',
    detail: tr
      ? 'Hedefleri tutturmak güveni artırır; kaçırmak azaltır. Güven sıfıra inerse kovulursun'
      : 'Meeting targets raises trust; missing them lowers it. If trust hits zero you are sacked',
    level: 'target',
  });
  return items;
}

function evaluateSeasonTargetOutcome(
  league: League,
  myTeam: Team,
  finalRank: number,
  quota: QuotaEntry,
  cupState: DomesticCupState | null,
  euroState: EuroState | null,
  currentTrust: number
): {
  metMainTarget: boolean;
  missedBadly: boolean;
  trustDelta: number;
  shouldFire: boolean;
  summary: string;
} {
  const spec = computeTeamSeasonTarget(league, { name: myTeam.name, rating: myTeam.rating }, quota);
  const totalTeams = Math.max(1, league.teams.length);

  const stageOrderCup: Record<string, number> = { 'Son 16': 1, 'Çeyrek Final': 2, 'Yarı Final': 3, Final: 4 };
  const reachedCupVal = cupState
    ? cupState.champion
      ? 5
      : Math.max(1, ...cupState.matches.filter((m) => m.hg !== undefined).map((m) => stageOrderCup[m.stage || 'Son 16'] || 1))
    : 0;
  const reqCupVal = spec.minCupStage ? (stageOrderCup[spec.minCupStage] || 3) : 0;
  const cupMet = !cupState || reqCupVal === 0 || reachedCupVal >= reqCupVal;

  const leagueMet = finalRank <= spec.targetRank;
  const metMainTarget = leagueMet && (spec.category !== 'title' || cupMet || finalRank === 1);

  const rankMiss = Math.max(0, finalRank - spec.targetRank);
  const missedBadly =
    (spec.category === 'title' && finalRank > 4 && !euroState?.champion && !cupState?.champion) ||
    (spec.category === 'euro' && rankMiss >= 5 && !euroState?.champion && !cupState?.champion) ||
    (spec.category === 'promotion' && finalRank > spec.targetRank + 3) ||
    (spec.category === 'survival' && finalRank > totalTeams - league.rel) ||
    (spec.category === 'top_half' && rankMiss >= 5);

  let trustDelta = 0;
  if (metMainTarget) {
    trustDelta += finalRank === 1 ? 12 : 6;
  } else {
    if (!leagueMet) trustDelta -= clamp(rankMiss * 2.5 + 3, 3, 18);
    if (spec.category === 'title' && !cupMet && finalRank > 2) trustDelta -= 3;
  }

  const projectedTrust = clamp(currentTrust + trustDelta, 0, 100);
  const shouldFire = projectedTrust <= 0 || (missedBadly && projectedTrust < 40);

  const summary = metMainTarget
    ? `Hedef tamamlandı (#${finalRank} / Hedef #${spec.targetRank})`
    : `Hedef kaçırıldı (#${finalRank} / Hedef #${spec.targetRank})`;

  return { metMainTarget, missedBadly, trustDelta, shouldFire, summary };
}

function generateTeam(id: string, seed: TeamSeed, leagueObj?: League, quotaObj?: QuotaEntry, lang: LangCode = 'tr'): Team {
  const players: Player[] = [];
  let n = 0;

  const customSeeds = getCustomSquadSeeds(seed.name);
  if (customSeeds && customSeeds.length > 0) {
    for (const [pName, pPos, pRating, pAge, pHeight, pWeight, pPos2, pPot, pFoot, pNationKey] of customSeeds) {
      const validPos: Pos = POS.includes(pPos) ? pPos : 'MO';
      const validPos2: Pos | null =
        pPos2 === undefined ? pickPos2(validPos) : pPos2 && POS.includes(pPos2) ? pPos2 : null;
      players.push(
        mkPlayer(
          `${id}-real-${n++}`,
          validPos,
          clamp(pRating, 35, 95),
          pAge,
          pPot,
          rnd(1, 4),
          pName,
          pHeight ?? undefined,
          pWeight ?? undefined,
          validPos2,
          pFoot ?? undefined,
          pNationKey ?? undefined
        )
      );
    }
  }

  const formation = pick(FORMATION_NAMES);
  const style = (['Dengeli', 'Dengeli', 'Hücum', 'Savunma'] as Style[])[rnd(0, 3)];
  const budget = Math.max(3, Math.round(Math.pow(Math.max(1, seed.rating - 55), 2) / 6));
  const xi = buildXI(players, formation);
  const avgRating = xi.length
    ? Math.round(
        xi.reduce((sum, pid) => sum + (players.find((pl) => pl.id === pid)?.rating ?? seed.rating), 0) / xi.length
      )
    : seed.rating;

  const boardGoal = leagueObj
    ? formatBoardGoalForTeam(
        leagueObj,
        { name: seed.name, rating: avgRating },
        quotaObj ?? { ucl: leagueObj.ucl, uel: leagueObj.uel, uecl: leagueObj.uecl },
        lang
      )
    : tSeasonTargetLabel(lang, {
        category: avgRating >= 82 ? 'title' : avgRating >= 74 ? 'euro' : 'survival',
        labelTr: '',
        labelEn: '',
        targetRank: avgRating >= 82 ? 2 : avgRating >= 74 ? 5 : 14,
      });

  return {
    id,
    name: seed.name,
    rating: avgRating,
    players,
    formation,
    style,
    xi,
    budget,
    setPieces: defaultSetPiecesForSquad(players),
    boardGoal,
    staff: defaultStaffForRating(avgRating),
    trainingFocus: 'Dengeli',
    trainingFacilityLevel: 1,
    stadiumLevel: (() => { const st = teamStarRating(avgRating); return st >= 5 ? 5 : st >= 4.5 ? 4 : st >= 4 ? 3 : st >= 3 ? 2 : 1; })(),
  };
}

function flagInitialRetirees(team: Team): { team: Team; names: string[] } {
  const names: string[] = [];
  const players = team.players.map((p) => {
    if (p.age >= 36) {
      names.push(p.name);
      return { ...p, retiring: true };
    }
    return p;
  });
  return { team: { ...team, players }, names };
}

function genClubSaleList(allTeams: Team[], excludeTeamId: string): ClubListedPlayer[] {
  const list: ClubListedPlayer[] = [];
  const others = shuffle(allTeams.filter((t) => t.id !== excludeTeamId));

  for (const tm of others) {
    if (list.length >= 45) break;
    const cands = tm.players.filter((p) => !p.retiring && p.loanStatus === 'none');
    if (!cands.length) continue;
    const picked = pick(cands);
    const fee = Math.max(0.5, Math.round(picked.val * (0.9 + Math.random() * 0.25) * 10) / 10);
    list.push({
      player: { ...picked, forSale: true, forLoan: false },
      clubId: tm.id,
      clubName: tm.name,
      leagueName: tm.id.split('-')[0] || 'Lig',
      fee,
    });
  }
  return list.sort((a, b) => b.player.rating - a.player.rating);
}

function genClubLoanList(allTeams: Team[], excludeTeamId: string): ClubListedPlayer[] {
  const list: ClubListedPlayer[] = [];
  const others = shuffle(allTeams.filter((t) => t.id !== excludeTeamId));

  for (const tm of others) {
    if (list.length >= 40) break;
    const cands = tm.players.filter((p) => !p.retiring && p.loanStatus === 'none');
    if (!cands.length) continue;
    const picked = pick(cands);
    const weeks = pick([12, 16, 20]);
    const fee = +(Math.max(0.2, Math.round(picked.val * 0.2 * 10) / 10)).toFixed(1);
    const buyOptionFee = Math.random() < 0.65
      ? Math.max(+(picked.val * 1.1).toFixed(1), +(fee + 1.0).toFixed(1))
      : undefined;
    list.push({
      player: { ...picked, forLoan: true, forSale: false, buyOptionFee },
      clubId: tm.id,
      clubName: tm.name,
      leagueName: tm.id.split('-')[0] || 'Lig',
      fee,
      loanWeeks: weeks,
      buyOptionFee,
    });
  }
  return list.sort((a, b) => (b.player.pot ?? b.player.rating) - (a.player.pot ?? a.player.rating));
}

function genFreeAgents(): Player[] {
  const plan: Pos[] = ['KL', 'STP', 'STP', 'SĞB', 'SLB', 'ÖL', 'MO', 'OO', 'SĞK', 'SLK', 'ST', 'ST'];
  return plan
    .map((pos) => {
      const age = Math.random() < 0.65 ? rnd(28, 35) : rnd(20, 27);
      const rating = rnd(56, 79);
      return mkPlayer(`fa-${uid()}`, pos, rating, age, undefined, 2);
    })
    .sort((a, b) => b.rating - a.rating);
}

function mapAnyTeam(game: Game, id: string, fn: (t: Team) => Team): Partial<Game> {
  const out: Partial<Game> = {};
  if (game.teams.some((x) => x.id === id)) out.teams = game.teams.map((x) => (x.id === id ? fn(x) : x));
  else if ((game.worldTeams || []).some((x) => x.id === id)) out.worldTeams = (game.worldTeams || []).map((x) => (x.id === id ? fn(x) : x));
  else if (game.euro && game.euro.rivals.some((x) => x.id === id)) out.euro = { ...game.euro, rivals: game.euro.rivals.map((x) => (x.id === id ? fn(x) : x)) };
  else if (game.cup && game.cup.extraTeams.some((x) => x.id === id)) out.cup = { ...game.cup, extraTeams: game.cup.extraTeams.map((x) => (x.id === id ? fn(x) : x)) };
  return out;
}

function recalcTeamRating(tm: Team): number {
  const xiPl = tm.xi.map((id) => tm.players.find((p) => p.id === id)).filter(Boolean) as Player[];
  if (xiPl.length < 11) return tm.rating;
  return Math.round(xiPl.reduce((s, p) => s + p.rating, 0) / xiPl.length);
}

function simulateOpponentTransfers(game: Game, countOverride?: number): string[] {
  const candidatesNews: { score: number; text: string }[] = [];
  // Oyuncunun kendi takımı hariç oyundaki tüm lig ve kulüpler (üst ligler, ikinci ligler, dünya ligleri)
  const allTeams = [...game.teams, ...(game.worldTeams || [])].filter((t) => t.id !== game.teamId && t.players.length > 0);
  if (allTeams.length < 4) return [];

  const isWindow = (game.phase || 'season') !== 'season';
  const base = isWindow ? Math.round(allTeams.length * 0.14) : Math.round(allTeams.length * 0.015);
  const movesCount = countOverride !== undefined ? Math.max(countOverride, Math.round(base * 0.6)) : isWindow ? Math.max(rnd(3, 5), base) : Math.max(Math.random() < 0.55 ? rnd(1, 2) : 0, base);

  for (let m = 0; m < movesCount; m++) {
    const buyer = pick(allTeams);
    // Satıcı: alıcıya yakın seviyede kulüpler (alt/üst lig dahil)
    const sellerPool = allTeams.filter((t) => t.id !== buyer.id && t.players.length > 16 && Math.abs(t.rating - buyer.rating) <= 14);
    const seller = sellerPool.length ? pick(sellerPool) : null;
    if (!seller) continue;

    const candidates = seller.players.filter(
      (p) => p.loanStatus !== 'loaned_out' && !p.retiring && p.rating <= buyer.rating + 6
    );
    if (!candidates.length) continue;

    const target = pick(candidates);
    const isLoan = !isWindow || Math.random() < 0.35;
    const fee = isLoan
      ? +(Math.max(0.2, target.val * 0.12)).toFixed(1)
      : +(Math.max(0.5, target.val * (0.92 + Math.random() * 0.2))).toFixed(1);
    if (buyer.budget < fee || buyer.players.length >= 35) continue;
    game.clubSaleList = (game.clubSaleList || []).filter((x) => x.player.id !== target.id);
    game.clubLoanList = (game.clubLoanList || []).filter((x) => x.player.id !== target.id);

    seller.players = seller.players.filter((x) => x.id !== target.id);
    seller.xi = buildXI(seller.players, seller.formation);
    seller.rating = recalcTeamRating(seller);
    seller.budget = +(seller.budget + fee).toFixed(1);

    const movedPlayer: Player = {
      ...target,
      id: uid(),
      forSale: false, forLoan: false,
      contract: isLoan ? target.contract : rnd(2, 4),
      loanStatus: isLoan ? 'loaned_in' : 'none',
      loanClub: isLoan ? seller.name : undefined,
      loanWeeks: isLoan ? pick([10, 14, 18]) : undefined,
      morale: clamp((target.morale || 70) + 6, 40, 100),
    };

    buyer.players.push(movedPlayer);
    buyer.xi = buildXI(buyer.players, buyer.formation);
    buyer.rating = recalcTeamRating(buyer);
    buyer.budget = Math.max(0.2, +(buyer.budget - fee).toFixed(1));

    candidatesNews.push({ score: target.rating, text: `TRANSFER: ${buyer.name} ← ${movedPlayer.name} (${seller.name}, ${fmt(fee)})` });
  }
  // Haber akışı şişmesin: en dikkat çeken 6 transfer
  return candidatesNews.sort((a, b) => b.score - a.score).slice(0, 6).map((x) => x.text);
}

const t = (s: string): TeamSeed[] =>
  s.split('|').map((x) => {
    const [name, r] = x.split(':');
    return { name: name.trim(), rating: Number(r) };
  });

// ---------- LİGLER (İSKOÇYA DAHİL, İSVİÇRE THUNERSEE UNITED ÜST LİGDE) ----------
const LEAGUES: League[] = [
  {
    id: 'premier', name: 'İngiltere Üst Ligi', country: 'İngiltere', cupName: 'İngiltere Federasyon Kupası', ucl: 5, uel: 3, uecl: 1, rel: 3,
    teams: t('Blue Manchester:87|North London Gunners:87|Merseyside Reds:86|West London Blues:85|Red Devils FC:83|North London Spurs:82|Black & White Castle:82|Birmingham Lions:81|South Coast Seagulls:80|South London Eagles:79|AFC Cherry Grove:78|Beehive FC:78|Cottagers Whites:78|Merseyside Blues:78|Sherwood Reds:79|Peacocks Whites:78|AFC Black Cats:78|Tractor Boys FC:78|Sky Blues FC:77|AFC Tigers:76'),
    secondDiv: t('Leicester Foxes:69|West Ham Hammers:70|Wolves Wanderers:69|Sheffield Blades:68|Southampton Saints:68|Burnley Clarets:68'),
  },
  {
    id: 'laliga', name: 'İspanya Üst Ligi', country: 'İspanya', cupName: 'İspanya Kral Kupası', ucl: 5, uel: 2, uecl: 1, rel: 3,
    teams: t('Royal Madrid CF:90|Barça F.C.:89|Atleti Colchoneros Madrid:84|Basque Lions FC:79|La Real Txuri-Urdin:77|F.C. Villa Submari:77|Los Beticos:76|F.C Nervion:73|València Murciélagos F.C.:72|Vigo Celestes F.C.:71|Los Rojillos:70|Los Azulones:69|Vallecas Rayito:69|Los Pericos:67|Los Albiazules:65|Levante Granotas FC:66|Elche Franjiverdes FC:66|Santander F.C.:65|La Coruña 1906:65|F.C. Malaga 1904:64'),
    secondDiv: t('Girona Blanquivermells FC:68|Mallorca Bermellones FC:67|Las Palmas Amarillos FC:67|Granada Nazaríes FC:66|Almería Indálicos FC:66|Cádiz Submarino FC:65'),
  },
  {
    id: 'bundesliga', name: 'Almanya Üst Ligi', country: 'Almanya', cupName: 'Almanya Kupası', ucl: 4, uel: 2, uecl: 2, rel: 3,
    teams: t('F.C. Bavyera Münih:89|BVB Yellow Wall:82|RB Roten Bullen:81|Bayer Werkself 04:84|VfB Schwaben 1893:77|Frankfurt Eagles:77|SCF Black Forest Eagles:72|TSG Hoffe 1899:71|Borussia Fohlen:69|FSV Karevalsverein 05:68|SV Werderaner:68|F.C. Fugger 1907:66|Union Köpenick 1966:66|F.C. Effzeh 48:64|HSV Dino 1887:63|Knappen 04 F.C.:64|SC Ostwestfalen 07:62|SV Kaiserlinde 07:61'),
    secondDiv: t('Hertha Alte Dame FC:67|Wolfsburg Wölfe SC:68|St. Pauli Kiezkicker FC:66|Heidenheim Brenz FC:65|Hannover Roten FC:65|Bochum Unabsteigbaren SC:65'),
  },
  {
    id: 'seriea', name: 'İtalya Üst Ligi', country: 'İtalya', cupName: 'İtalya Kupası', ucl: 4, uel: 2, uecl: 2, rel: 3,
    teams: t('Lombardia Milano:86|SSC Blue Napoli:84|Piemonte Calcio:82|Milano F.C.:82|Bergamo Calcio F.C.:82|1927 Roma F.C.:78|Latium F.C.:77|Firenze Calcio:75|Bologna Rossoblu 09:75|Torino Granata:70|Genova F.C.:68|Udine F.C.:69|Sassuolo F.C.:66|Lario Como F.C.:72|Frosinone Giallazzurri:62|Cagliari 1920:66|Brianzoli Monza 1912:63|Salento Lecce 1908:64|Venezia Laguna F.C.:64|Ducale Parma 1913:66'),
    secondDiv: t('Verona Gialloblù SC:65|Empoli Azzurri FC:65|Palermo Rosanero FC:64|Cremonese Grigiorossi FC:64|Sampdoria Blucerchiati FC:64|Pisa Nerazzurri FC:63'),
  },
  {
    id: 'ligue1', name: 'Fransa Üst Ligi', country: 'Fransa', cupName: 'Fransa Federasyon Kupası', ucl: 3, uel: 2, uecl: 2, rel: 3,
    teams: t('Paris Rouge Bleu:88|Marseille Phoceens FC:79|Lyon Gones F.C.:76|Monaco Rouge et Blanc:77|Lille Nord Dogues:76|Lens Sang et Or:74|Nice aiglons F.C.:74|Rennes 1901:73|Strasbourg alsace:71|Garonne Toulouse F.C.:69|Brest Armorique F.C.:70|La havre Normandie 72:64|Lorient Merlus F.C.:63|Bourgogne Auxerre 1905:66|Angers anjou:65|Paris Sud Bleu F.C.:64|Champagne Troyes F.C.:61|Le mans Sarthe:62'),
    secondDiv: t('Saint-Étienne Verts FC:65|Reims Champenois FC:65|Nantes Canaris FC:65|Montpellier Paillade SC:64|Metz Grenats FC:64|Guingamp Armor FC:63'),
  },
  {
    id: 'portugal', name: 'Portekiz Üst Ligi', country: 'Portekiz', cupName: 'Portekiz Kupası', ucl: 2, uel: 1, uecl: 1, rel: 3,
    teams: t('Porto Dragões F.C.:79|Lisboa Águias 1904:79|Lisboa Leões 1906:80|Açores Bravos F.C.:62|Arouca Lobos:59|Viseu Viriatos F.C.:57|Barcelos Galos F.C.:64|Braga 1921:75|Moreira de Cónegos:62|Vila Nova Famalicão:65|Madeira Alvinegros:59|Ribatejo Alverca F.C.:57|Amadora Tricolores:58|Guimarães Conquistadores:68|Madeira leoes:58|Casapianos 1920:60|Vila do Conde Rio:60|Cascais Estoril F.C.:63'),
    secondDiv: t('Porto Siyah Beyaz:58|Vizela Mavi Beyaz:57|Ferreira Sarı Yeşil:56|Chaves Mavi Kırmızı:56|Algarve Siyah Beyaz:57|Tondela Sarı Yeşil:56'),
  },
  {
    id: 'eredivisie', name: 'Hollanda Üst Ligi', country: 'Hollanda', cupName: 'Hollanda Kupası', ucl: 2, uel: 2, uecl: 2, rel: 3,
    teams: t('Eindhoven Boeren:80|Amsterdam Goden:76|Rotterdam Noord Kameraden:77|Utrecht Domsted:68|Alkmaar Kaas F.C.:72|Twente Tukker F.C.:70|Deventer kowet eagles:63|Sparta Kasteel F.C.:65|Heerenveen Frisia:66|Nijmegen Keizer F.C.:65|Zwolle Blauw F.C.:60|Sittard fortunezen:60|Groningen Noorden F.C.:60|Velsen Telstar Leeuwen:57|Kralingen Excelsior:58|Den Haag Ooievaar F.C.:57|Cambuur Leeuwarden:57|Tilburg Willem:58'),
    secondDiv: t('Almelo Siyah Beyaz:58|Breda Sarı Siyah:58|Sahil Turuncu SK:56|Waalwijk Sarı Mavi:57|Flevoland SK:57|Gelderland SK:56'),
  },
  {
    id: 'belgium', name: 'Belçika Üst Ligi', country: 'Belçika', cupName: 'Belçika Kupası', ucl: 1, uel: 2, uecl: 2, rel: 2,
    teams: t('Saint-Gilloise Union:76|Brugge Blauw 1891:77|Charleroi Zèbres:65|Gent Buffalo F.C.:72|Anderlecht Paars-Wit:74|Genk Limburg Blauw:73|Liège Rouches:69|Lommel Noord-Limburg:61|Westerlo Kemphanen:64|Beveren Leeuwen:61|Leuven Heverlee:64|Sint-Truiden Kanaries:63|Antwerp Great Old:72|Brugge Groen 1899:65|Waregem Essevee:62|Mechelen Kakkers:66|La Louvière Loups:60|Kortrijk Kerels:62'),
    secondDiv: t('Deinze Turuncu Siyah:60|Lierse Sarı Siyah:60|Ostend Mor Sarı:59|Eupen Siyah Beyaz:60'),
  },
  {
    id: 'superlig', name: 'Türkiye Süper Ligi', country: 'Türkiye', cupName: 'Türkiye Kupası', ucl: 2, uel: 2, uecl: 3, rel: 3,
    teams: t('Galata 1905 F.C.:80|Fener 1907 F.C.:79|Beşiktaş 1903 F.C.:77|Trabzon 1967:73|Başakşehir F.C.:72|Samsun 1965 F.C.:72|Göztepe 1925 F.C.:71|Konya 1922 F.C.:69|Alanya 1948 F.C.:70|Kasımpaşa 1921 F.C.:69|Rize 1953 F.C.:70|Gaziantep 1988:68|Amed 1990 F.C.:68|Eyüp 1919 F.C.:68|Kocaeli Körfez F.C.:69|Ankara Gençler 1923:68|Dadaşlar 1968 F.C.:68|Çorum Hitit 1967:69'),
    secondDiv: t('Kayseri 1966 FC:64|Antalya 1966 FC:64|Sivas 1967 SC:63|Karagümrük 1926 SC:63|Bodrum 1931 SC:63|Bursa 1963 SC:62'),
  },
  {
    id: 'scotland', name: 'İskoçya Üst Ligi', country: 'İskoçya', cupName: 'İskoçya Kupası', ucl: 0, uel: 1, uecl: 2, rel: 3,
    teams: t('Celtic Bhoys FC:77|Rangers Gers FC:76|Hearts Jambos FC:72|Aberdeen Dons FC:70|Hibernian Hibees FC:69|Dundee United Terrors FC:67|Motherwell Well FC:66|Kilmarnock Killie FC:65|St. Mirren Buddies FC:65|Dundee Dark Blues FC:64|St. Johnstone Saints FC:63|Falkirk Bairns FC:62'),
    secondDiv: t('Ayr United Honest FC:61|Partick Thistle Jags FC:61|Dunfermline Pars FC:60|Raith Rovers Stark FC:60'),
  },
  {
    id: 'switzerland', name: 'İsviçre Üst Ligi', country: 'İsviçre', cupName: 'İsviçre Kupası', ucl: 0, uel: 0, uecl: 2, rel: 2,
    teams: t('Bern Young Boys SC:74|Basel Rhine FC:73|Zurich Limmat SC:71|Geneva Rhone FC:70|Lugano Ceresio SC:70|St. Gallen Espen FC:68|Sion Valais FC:64|Lucerne Vierwaldstätter FC:67|Winterthur Eulach SC:64|Lausanne Lake FC:65|Yverdon Jura FC:62|Thunersee United:66'),
    secondDiv: t('Grasshopper Zürich SC:65|Aarau Siyah Kırmızı:61|Vaduz Kırmızı Beyaz:60|Xamax Kırmızı Siyah:60'),
  },
  {
    id: 'croatia', name: 'Hırvatistan Üst Ligi', country: 'Hırvatistan', cupName: 'Hırvatistan Kupası', ucl: 0, uel: 1, uecl: 1, rel: 2,
    teams: t('Zagreb Modri FC:75|Split Bili FC:73|Kvarner Bijeli SC:71|Drava Bijelo-Plavi:69|Kajzerica Lokosi:65|Varaždin Krojači FC:65|Koprivnica Farmaceuti:62|Turopolje Crveno-Plavi:64|Pula Zeleno-Žuti:63|Rudeš Plavo-Bijeli:61'),
    secondDiv: t('Šibenik Turuncu Siyah:60|Cibalia Mavi Beyaz:59|Vukovar Mavi Beyaz:58|Opatija Siyah Beyaz:58'),
  },
  {
    id: 'norway', name: 'Norveç Üst Ligi', country: 'Norveç', cupName: 'Norveç Kupası', ucl: 2, uel: 1, uecl: 1, rel: 2,
    teams: t('Bodø Yellow Storm:75|Stavanger Vikings FC:69|Lillestrøm Canaries FC:67|Trondheim Trolls FC:70|Molde Blue Waves:73|Tromsø Polar Reds:65|Bergen Red Lions:71|Oslo Vålerenga Blues:68|Sarpsborg 08 United:65|Oslo KFUM Reds:64|Hamar Green Lions:62|Fredrikstad Royals FC:66|Sandefjord Mariners:62|Kristiansund Owls:63|Aalesund Sun-Blues:63|Kristiansand Start FC:62'),
    secondDiv: t('Stabæk Mavi Beyaz:61|Strømsgodset Lacivert:61|Haugesund Mavi Beyaz:60|Kongsvinger Kırmızı Beyaz:59'),
  },
  {
    id: 'denmark', name: 'Danimarka Üst Ligi', country: 'Danimarka', cupName: 'Danimarka Kupası', ucl: 1, uel: 1, uecl: 2, rel: 2,
    teams: t('Copenhagen Lions FC:76|Midtjylland Wolves FC:74|Brøndby Yellow-Blues:72|Aarhus White Lions:69|Nordsjælland Tigers:71|Viborg Green Army:66|Randers Horses FC:66|Silkeborg Lake Reds:68|Odense Strikers FC:65|Haderslev Sky-Blues:64|Lyngby Royal Blues:64|Horsens Yellows FC:63'),
    secondDiv: t('AaB Kırmızı Beyaz:62|Vejle Kırmızı Beyaz:61|Esbjerg Mavi Beyaz:61|Fredericia Kırmızı Siyah:60'),
  },
  {
    id: 'austria', name: 'Avusturya Üst Ligi', country: 'Avusturya', cupName: 'Avusturya Kupası', ucl: 1, uel: 2, uecl: 2, rel: 2,
    teams: t('Salzburg Alps FC:76|Graz Blackies SC:73|Vienna Rapidia SC:71|Vienna Austriana FC:69|Linz Athletes FC:70|Wolfsberg Wolves SC:67|Hartberg Eagles FC:65|Wattens Tyrolians:63|Linz Danube SC:63|Graz Devils SC:62|Mödling Admirals:63|Lustenau Rhine SC:62'),
    secondDiv: t('Ried Yeşil Siyah:61|Altach Siyah Beyaz:61|St. Pölten Sarı Mavi:60|Klagenfurt Mor Beyaz:60'),
  },
  {
    id: 'sweden', name: 'İsveç Üst Ligi', country: 'İsveç', cupName: 'İsveç Kupası', ucl: 0, uel: 1, uecl: 2, rel: 2,
    teams: t('Malmö Diadem FC:73|Stockholm Gnaget FC:69|Djurgården Iron Stoves:70|Hammarby Bajen FC:69|Gothenburg Angels FC:67|Gothenburg Hacken SC:68|Borg Elfs FC:70|Uppsala Siriuns FC:65|Norrköping Pekings FC:66|Halmstad Bollklubben:63|Mjällby Islanders FC:65|Västerås VSK FC:61|Örgryte Society FC:62|Helsingborg Sound FC:63|Landskrona Sound FC:62|Sundsvall Giffarna:61'),
    secondDiv: t('Kalmar Kırmızı Beyaz:61|Örebro Siyah Beyaz:60|Degerfors Kırmızı Beyaz:60|GAIS Yeşil Siyah:60'),
  },
  {
    id: 'russia', name: 'Rusya Üst Ligi', country: 'Rusya', cupName: 'Rusya Kupası', ucl: 1, uel: 0, uecl: 3, rel: 2,
    teams: t('St. Petersburg Zenitians:77|Moskva Dynamo Icons:73|Moskva Myaso SC:74|Krasnodar Bulls FC:75|Moskva Konniki SC:74|Kazan Ruby Stones:68|Kaliningrad Baltics SC:65|Rostov Selmash Don:69|Samara Krylya FC:67|Orenburg Gasmen FC:64|Moskva Parovozy SC:72|Grozny Wolves SC:66|Makhachkala Caspian FC:63|Moskva Rodina SC:63|Tolyatti Volga Eagles:64|Voronej Fakel FC:64'),
    secondDiv: t('Arsenal Tula Kırmızı Sarı:62|Ural Turuncu Siyah:62|Torpedo Siyah Beyaz:61|Sochi Mavi Beyaz:61'),
  },
  {
    id: 'ukraine', name: 'Ukrayna Üst Ligi', country: 'Ukrayna', cupName: 'Ukrayna Kupası', ucl: 1, uel: 1, uecl: 1, rel: 2,
    teams: t('Donetsk Miners FC:75|Kyiv Dynamo FC:74|Odesa Sailors FC:63|Luhansk Dawn FC:68|Kharkiv Metalist 1925:65|Kryvyi Rih Kryvbas FC:68|Zhytomyr Polissia FC:67|Lviv Carpathians FC:64|Kyiv Obolon Brewers:61|Kovalivka Kolos FC:65|Cherkasy LNZ FC:63|Rivne Veres FC:62|Kyiv Leftbank FC:62|Dunaivtsi Epitsentr SC:61|Kudrivka Villagers FC:60|Chernivtsi Bukovyna SC:60'),
    secondDiv: t('Vorskla Yeşil Beyaz:61|Oleksandriya Sarı Siyah:60|Poltava Bordo Altın:59|Inhulets Kırmızı Sarı:59'),
  },
  {
    id: 'poland', name: 'Polonya Üst Ligi', country: 'Polonya', cupName: 'Polonya Kupası', ucl: 0, uel: 2, uecl: 0, rel: 3,
    teams: t('Poznań Railwaymen SC:72|Zabrze Coalminers SC:68|Warsaw Legionaries FC:72|Gliwice Piastunki SC:66|Szczecin Portowcy FC:69|Kraków White Stars FC:66|Lubin Miedziowi SC:66|Katowice Gieksa SC:63|Białystok Jaga FC:71|Lublin Motorowcy FC:63|Kielce Scyzory SC:64|Łódź Widzewiacy FC:66|Kraków Pasy SC:67|Częstochowa Steelmen FC:71|Płock Nafciarze SC:64|Radom Warchoły FC:64|Wrocław Trójkolorowi SC:68|Kraków Wieczystemi FC:62'),
    secondDiv: t('Lechia Yeşil Beyaz:62|Arka Sarı Mavi:61|Miedź Mavi Yeşil:61|ŁKS Kırmızı Beyaz:61'),
  },
  {
    id: 'greece', name: 'Yunanistan Üst Ligi', country: 'Yunanistan', cupName: 'Yunanistan Kupası', ucl: 1, uel: 2, uecl: 1, rel: 2,
    teams: t('Panathinaikos Trifilli FC:73|Olympiacos Thrylos FC:75|AEK Enosi FC:73|PAOK Dikefalos FC:74|Aris God FC:69|OFI Omilos FC:65|Kifisia Northern FC:62|Iraklis Gireos FC:63|Kalamata Mavri Thyella FC:61|Panetolikos Titormos FC:63|Asteras Arkades FC:64|Atromitos Shepherd FC:65|Levadiakos Parnassos FC:61|Volos Magnesia FC:63'),
    secondDiv: t('Larissa Bordo Beyaz:61|Panserraikos Kırmızı Beyaz:60|Lamia Mavi Beyaz:60|Chania Mavi Beyaz:59'),
  },
  {
    id: 'serbia', name: 'Sırbistan Üst Ligi', country: 'Sırbistan', cupName: 'Sırbistan Kupası', ucl: 0, uel: 1, uecl: 1, rel: 2,
    teams: t('Red Star Delije FC:74|Vojvodina Lale FC:67|Železničar Railwaymen SC:62|IMT Traktoristi FC:61|Čukarički Brđani SC:66|Radnički Đavoli FC:65|Radnik Radnici SC:61|Novi Pazar Plavi FC:63|Partizan Grobari FC:71|Mladost Plavi SC:63|Mačva Provincijalci FC:60|OFK Romantičari FC:64|Radnički Real FC:62|Zemun Taurunum FC:60'),
    secondDiv: t('TSC Mavi Beyaz:62|Napredak Kırmızı Beyaz:60|Voždovac Kırmızı Beyaz:60|Javor Beyaz Kırmızı:59'),
  },
  {
    id: 'czechia', name: 'Çekya Üst Ligi', country: 'Çekya', cupName: 'Çekya Kupası', ucl: 1, uel: 2, uecl: 1, rel: 2,
    teams: t('Slavia Sešívaní:74|Sparta Rudí:74|Viktoria Plzeňáci:72|Baník Chachar:68|Bohemians Klokani:64|Slovan Modrobílí:65|Sigma Hanáci:65|Jablonec Stromovci:63|Teplice Skláři:63|Slovácko Modrobílí:66|Hradec Votroci:64|Mladá Boleslav Bruslaři:66|Pardubice Perníkáři:62|Zlín Ševci:61|Zbrojovka Brněnští:61|Artis Morava:60'),
    secondDiv: t('Karviná Yeşil Beyaz:61|Dukla Bordo Sarı:60|Opava Sarı Mavi:59|Příbram Yeşil Siyah:59'),
  },
  {
    id: 'romania', name: 'Romanya Üst Ligi', country: 'Romanya', cupName: 'Romanya Kupası', ucl: 0, uel: 1, uecl: 1, rel: 2,
    teams: t('FCSB Roș-Albaștri FC:71|Dinamo Câinii FC:66|Rapid Giuleșteni SC:68|Universitatea Știința FC:69|CFR Feroviarii SC:70|Cluj Șepcile Roșii FC:66|Farul Marinarii FC:66|Petrolul Lupii SC:64|UTA Bătrâna Doamnă FC:63|Oțelul Oțelarii SC:64|Botoșani Nordiștii FC:62|Argeș Alb-Violeții SC:62|Corvinul Corbii FC:61|Sepsi Secuii SC:65|Voluntari Ilfovenii FC:61|Csíkszereda Ciucanii FC:60'),
    secondDiv: t('Hermannstadt Kırmızı Siyah:61|Poli Iași Mavi Beyaz:60|FCU Craiova Mavi Beyaz:60|Chindia Kırmızı Mavi:59'),
  },
  {
    id: 'championship', name: 'İngiltere 2. Lig', country: 'İngiltere', cupName: 'İngiltere Federasyon Kupası', ucl: 0, uel: 0, uecl: 0, rel: 3, isSecondDiv: true,
    teams: t("Leicester Foxes:73|West Ham Hammers:74|Wolves Wanderers:73|Sheffield Blades:71|Southampton Saints:72|Burnley Clarets:72|Watford Hornets:69|West Brom Baggies:70|Norwich Canaries:70|Middlesbrough Boro:70|Millwall Lions:68|Bristol Robins:68|Blackburn Rovers:68|Stoke Potters:68|Swansea Swans:67|Derby Rams:67|Preston Lilywhites:67|QPR Hoops:66|Portsmouth Pompey:66|Sheffield Owls:66|Oxford U's:64|Charlton Addicks:64|Wrexham Red Dragons:65|Bolton Trotters:64"),
    secondDiv: t('Kuzey Vadisi SK:62|Güney Tepe SK:61|Batı Liman SK:60|Doğu Boğaz SK:60'),
  },
  {
    id: 'laliga2', name: 'İspanya 2. Ligi', country: 'İspanya', cupName: 'İspanya Kral Kupası', ucl: 0, uel: 0, uecl: 0, rel: 4, isSecondDiv: true,
    teams: t('Girona Blanquivermells FC:71|Mallorca Bermellones FC:70|Las Palmas Amarillos FC:70|Granada Nazaríes FC:69|Almería Indálicos FC:69|Cádiz Submarino FC:68|Oviedo Carbayones FC:68|Sporting Rojiblancos FC:68|Eibar Armeros FC:67|Tenerife Blanquiazules FC:67|Los Pucelanos:68|El Lega:67|Burgos Blanquinegros FC:66|Albacete Queso Mecánico:66|Córdoba Califas FC:65|Castellón Albinegros FC:65|Eldense Azulgranas FC:64|Pirineos Tricolors FC:64|Sabadell Arlequinados FC:63|Ceuta Caballas FC:63|Celta Fortuna Celestes FC:64|Real Sociedad Sanse FC:64'),
    secondDiv: t('Huesca Bordo Mavi:63|Zaragoza Mavi Beyaz:63|Mirandés Kırmızı Siyah:62|Cartagena Siyah Beyaz:61'),
  },
  {
    id: 'bundesliga2', name: 'Almanya 2. Ligi', country: 'Almanya', cupName: 'Almanya Kupası', ucl: 0, uel: 0, uecl: 0, rel: 2, isSecondDiv: true,
    teams: t('Hertha Alte Dame FC:71|Nürnberg Clubberer FC:68|Magdeburg Bördebauern FC:67|Wolfsburg Wölfe SC:71|Kaiserslautern Roten Teufel FC:68|Heidenheim Brenz FC:69|Hannover Roten FC:69|Bielefeld Arminen FC:65|Bochum Unabsteigbaren SC:69|St. Pauli Kiezkicker FC:70|Dresden Dynamo SC:65|Braunschweig Löwen SC:65|Osnabrück Lila-Weißen SC:63|Greuther Fürth Kleeblätter FC:66|Darmstadt Lilien SC:67|Karlsruhe Blau-Weiße SC:68|Holstein Störche SC:68|Cottbus Lausitzer FC:63'),
    secondDiv: t('Spree Güney SK:61|Taunus SK:60|Harz Mavi:59|Rheinland SK:59'),
  },
  {
    id: 'serieb', name: 'İtalya 2. Ligi', country: 'İtalya', cupName: 'İtalya Kupası', ucl: 0, uel: 0, uecl: 0, rel: 3, isSecondDiv: true,
    teams: t('Palermo Rosanero FC:68|Modena Canarini SC:66|Ascoli Picchio FC:63|Cesena Cavallucci FC:65|Avellino Lupi FC:63|Benevento Stregoni SC:63|Pisa Nerazzurri FC:67|Mantova Virgiliani FC:64|Südtirol Biancorossi FC:64|Verona Gialloblù SC:69|Padova Biancoscudati FC:62|Carrarese Apuani FC:62|Cremonese Grigiorossi FC:68|Juve Stabia Vespe FC:64|Sampdoria Blucerchiati FC:68|Virtus Entella Diavoli Neri FC:61|Catanzaro Aquile FC:66|Arezzo Amaranto FC:61|Vicenza Biancorossi FC:62|Empoli Azzurri FC:69'),
    secondDiv: t('Basilicata SK:59|Molise SK:59|Trentino SK:58|Val d Aosta SK:58'),
  },
  {
    id: 'ligue2', name: 'Fransa 2. Ligi', country: 'Fransa', cupName: 'Fransa Federasyon Kupası', ucl: 0, uel: 0, uecl: 0, rel: 2, isSecondDiv: true,
    teams: t("Saint-Étienne Verts FC:69|Nancy Chardons FC:63|Montpellier Paillade SC:68|Reims Champenois FC:69|Metz Grenats FC:68|Pau Béarnais FC:64|Red Star Audoniens FC:63|Annecy Reds FC:64|Dijon Ducs FC:63|Dunkerque Maritimes FC:65|Rodez Ruthénois FC:64|Nantes Canaris FC:69|Guingamp Armor FC:66|Boulogne Côte d'Opale FC:62|Laval Tango FC:65|Clermont Auvergnats FC:65|Sochaux Lionceaux FC:64|Grenoble Alpins FC:64"),
    secondDiv: t('Aveyron SK:59|Charente SK:58|Doubs SK:58|Marne SK:57'),
  },
  {
    id: 'tff1lig', name: 'Türkiye 1. Lig', country: 'Türkiye', cupName: 'Türkiye Kupası', ucl: 0, uel: 0, uecl: 0, rel: 3, isSecondDiv: true,
    teams: t(`Bursa 1963 SC:65|Kayseri 1966 FC:67|Batman 1969 SC:61|Iğdır 2016 FK:64|Bodrum 1931 SC:66|Keçiören 1945 SC:63|Mardin 1969 SC:60|Esenler 1959 SC:63|Antalya 1966 FC:67|Muğla 1967 SC:60|Karagümrük 1926 SC:66|Sarıyer 1940 FC:61|Ümraniye 1938 SC:63|Manisa 1965 FC:63|Bandırma 1965 SC:64|Vanspor 1982 FC:62|Pendik 1950 FC:64|Sivas 1967 SC:67|Bolu 1965 SC:63|İstanbul 1926 FC:64|${ERZURUM_GENCLER_TEAM}:72`),
    secondDiv: t('Toros Kırmızı SK:58|Güneydoğu Mavi SK:57|Kuzey Anadolu SK:57|Batı Karadeniz SK:57'),
  },
];

// ---------- 6 ÜST/ALT LİG ÇİFTİNİN VERİ BANKASI PUAN DURUMUNA GÖRE YÜKSELME / DÜŞME GEÇİŞİ ----------
function getPairedSixLeague(leagueId: string): { topLeague: League; bottomLeague: League } | null {
  for (const [topId, botId] of SIX_LEAGUE_PAIRS) {
    if (leagueId === topId || leagueId === botId) {
      const topLeague = LEAGUES.find((l) => l.id === topId);
      const bottomLeague = LEAGUES.find((l) => l.id === botId);
      if (topLeague && bottomLeague) return { topLeague, bottomLeague };
    }
  }
  return null;
}

function getLeagueStandingsFromDataBank(
  lg: League,
  game: Game,
  activeTable: Row[]
): Row[] {
  if (lg.id === game.leagueId && activeTable.length > 0) {
    return activeTable;
  }
  const snapRows = game.worldLeagues?.[lg.id]?.rows;
  if (snapRows && snapRows.length > 0) {
    return [...snapRows].sort((x, y) => y.pts - x.pts || y.gd - x.gd || y.gf - x.gf || x.name.localeCompare(y.name));
  }
  return lg.teams.map((sd, idx) => ({
    teamId: `${lg.id}-${idx}`,
    name: sd.name,
    p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, gd: 0, pts: 0,
  }));
}

function computeSixLeaguePairTransitions(
  game: Game,
  activeTable: Row[]
): {
  leagueSeedsById: Record<string, TeamSeed[]>;
  promotedNamesByLeague: Record<string, string[]>;
  relegatedNamesByLeague: Record<string, string[]>;
} {
  const leagueSeedsById: Record<string, TeamSeed[]> = {};
  const promotedNamesByLeague: Record<string, string[]> = {};
  const relegatedNamesByLeague: Record<string, string[]> = {};

  LEAGUES.forEach((lg) => {
    leagueSeedsById[lg.id] = lg.teams.map((s) => ({ ...s }));
    promotedNamesByLeague[lg.id] = [];
    relegatedNamesByLeague[lg.id] = [];
  });

  SIX_LEAGUE_PAIRS.forEach(([topId, botId]) => {
    const topLg = LEAGUES.find((l) => l.id === topId);
    const botLg = LEAGUES.find((l) => l.id === botId);
    if (!topLg || !botLg) return;

    const topStandings = getLeagueStandingsFromDataBank(topLg, game, activeTable);
    const botStandings = getLeagueStandingsFromDataBank(botLg, game, activeTable);

    const swapCount = Math.min(3, topStandings.length, botStandings.length);
    const relegatedNames = topStandings.slice(-swapCount).map((r) => r.name);
    const promotedNames = botStandings.slice(0, swapCount).map((r) => r.name);

    const ratingLookup = new Map<string, number>();
    [...topLg.teams, ...botLg.teams, ...(topLg.secondDiv || []), ...(botLg.secondDiv || [])].forEach((sd) => {
      ratingLookup.set(sd.name, sd.rating);
    });
    game.teams.forEach((tm) => ratingLookup.set(tm.name, tm.rating));
    (game.worldTeams || []).forEach((tm) => ratingLookup.set(tm.name, tm.rating));

    const topStayers = topLg.teams.filter((sd) => !relegatedNames.includes(sd.name));
    const botStayers = botLg.teams.filter((sd) => !promotedNames.includes(sd.name));

    const nextTopSeeds: TeamSeed[] = [
      ...topStayers,
      ...promotedNames.map((nm) => ({
        name: nm,
        rating: clamp((ratingLookup.get(nm) ?? 68) + 2, 62, 84),
      })),
    ];

    const nextBotSeeds: TeamSeed[] = [
      ...botStayers,
      ...relegatedNames.map((nm) => ({
        name: nm,
        rating: clamp((ratingLookup.get(nm) ?? 72) - 2, 56, 76),
      })),
    ];

    leagueSeedsById[topId] = nextTopSeeds;
    leagueSeedsById[botId] = nextBotSeeds;
    promotedNamesByLeague[topId] = promotedNames;
    relegatedNamesByLeague[topId] = relegatedNames;
    promotedNamesByLeague[botId] = promotedNames;
    relegatedNamesByLeague[botId] = relegatedNames;
  });

  return { leagueSeedsById, promotedNamesByLeague, relegatedNamesByLeague };
}

function buildAllWorldTeams(
  selectedLeague: League,
  selectedIndex: number,
  seedOverrides?: Record<string, TeamSeed[]>,
  lang: LangCode = 'tr'
): {
  teams: Team[];
  myId: string;
  allWorldTeams: Team[];
} {
  const activeSeeds = seedOverrides?.[selectedLeague.id] || selectedLeague.teams;
  const rawTeams = activeSeeds.map((seed, i) => {
    try {
      return generateTeam(`${selectedLeague.id}-${i}`, seed, selectedLeague, undefined, lang);
    } catch {
      return generateTeam(`${selectedLeague.id}-${i}`, { name: seed.name, rating: Number(seed.rating) || 70 }, selectedLeague, undefined, lang);
    }
  });

  const safeIndex = Math.max(0, Math.min(selectedIndex, rawTeams.length - 1));
  const myId = `${selectedLeague.id}-${safeIndex}`;
  const flagged = flagInitialRetirees(rawTeams[safeIndex]);
  const teams = rawTeams.map((tm, i) => (i === safeIndex ? flagged.team : tm));

  const otherLeagueTeams: Team[] = [];
  LEAGUES.filter((l) => l.id !== selectedLeague.id).forEach((lg) => {
    const lgSeeds = seedOverrides?.[lg.id] || lg.teams;
    lgSeeds.forEach((seed, idx) => {
      otherLeagueTeams.push(generateTeam(`${lg.id}-${idx}`, seed, lg, undefined, lang));
    });
  });

  return { teams, myId, allWorldTeams: [...teams, ...otherLeagueTeams] };
}

function defaultLeagueQuotas(): Record<string, QuotaEntry> {
  const out: Record<string, QuotaEntry> = {};
  LEAGUES.forEach((l) => { out[l.id] = { ucl: l.ucl, uel: l.uel, uecl: l.uecl }; });
  return out;
}

function season1LeagueQuotas(): Record<string, QuotaEntry> {
  const out: Record<string, QuotaEntry> = {};
  LEAGUES.forEach((l) => {
    const q = SEASON_1_COUNTRY_QUOTAS[l.country];
    out[l.id] = q ? { ...q } : { ucl: l.ucl, uel: l.uel, uecl: l.uecl };
  });
  return out;
}

function emptyCountryPoints(): Record<string, number> {
  const out: Record<string, number> = {};
  LEAGUES.filter((l) => !l.isSecondDiv).forEach((l) => { out[l.id] = 0; });
  return out;
}

function getLeagueQuota(g: Game, league: League): QuotaEntry {
  return g.leagueQuotas?.[league.id] ?? { ucl: league.ucl, uel: league.uel, uecl: league.uecl };
}

function cupForRank(quota: QuotaEntry, rank: number): CupType | null {
  if (rank <= quota.ucl) return 'UCL';
  if (rank <= quota.ucl + quota.uel) return 'UEL';
  if (rank <= quota.ucl + quota.uel + quota.uecl) return 'UECL';
  return null;
}

function fixedSeason1CupForTeam(teamName: string): CupType | null {
  if (SEASON_1_POOL_BY_CUP.UCL.some((x) => x.name === teamName)) return 'UCL';
  if (SEASON_1_POOL_BY_CUP.UEL.some((x) => x.name === teamName)) return 'UEL';
  if (SEASON_1_POOL_BY_CUP.UECL.some((x) => x.name === teamName)) return 'UECL';
  return null;
}

function simulateSeasonCpuEuroPoints(
  myLeagueId: string,
  quotas: Record<string, QuotaEntry>,
  myClubCurrentPts: number
): Record<string, number> {
  const seasonPts = emptyCountryPoints();
  LEAGUES.filter((l) => !l.isSecondDiv).forEach((l) => {
    const q = quotas[l.id] ?? { ucl: l.ucl, uel: l.uel, uecl: l.uecl };
    const sortedSeeds = [...l.teams].sort((a, b) => b.rating - a.rating);
    const totalSlots = q.ucl + q.uel + q.uecl;

    for (let idx = 0; idx < totalSlots && idx < sortedSeeds.length; idx++) {
      if (l.id === myLeagueId && idx === 0 && myClubCurrentPts > 0) continue;
      const cup: CupType = idx < q.ucl ? 'UCL' : idx < q.ucl + q.uel ? 'UEL' : 'UECL';
      const meta = CUP_META[cup];
      const rules = EURO_COEFF_MATCH[cup];
      const seed = sortedSeeds[idx];
      const strengthFactor = clamp((seed.rating - meta.minR + 6) / Math.max(8, meta.maxR - meta.minR + 6), 0.15, 0.95);

      let teamPts = 0;
      for (let m = 0; m < 8; m++) {
        const roll = Math.random();
        if (roll < 0.15 + strengthFactor * 0.55) teamPts += rules.win;
        else if (roll < 0.40 + strengthFactor * 0.45) teamPts += rules.draw;
        else teamPts += rules.loss;
      }
      if (strengthFactor >= 0.45) {
        const koRounds = strengthFactor >= 0.8 ? 4 : strengthFactor >= 0.65 ? 3 : 2;
        for (let r = 0; r < koRounds; r++) {
          teamPts += EURO_COEFF_PASS;
          for (let leg = 0; leg < 2; leg++) {
            const roll = Math.random();
            if (roll < 0.25 + strengthFactor * 0.45) teamPts += rules.win;
            else if (roll < 0.55 + strengthFactor * 0.35) teamPts += rules.draw;
            else teamPts += rules.loss;
          }
        }
      }
      seasonPts[l.id] = +((seasonPts[l.id] || 0) + teamPts).toFixed(2);
    }
  });
  if (myClubCurrentPts > 0 && seasonPts[myLeagueId] !== undefined) {
    seasonPts[myLeagueId] = +((seasonPts[myLeagueId] || 0) + myClubCurrentPts).toFixed(2);
  }
  return seasonPts;
}

function redistributeQuotasFromPoints(
  seasonPoints: Record<string, number>,
  prevQuotas: Record<string, QuotaEntry>
): { nextQuotas: Record<string, QuotaEntry>; ranking: { league: League; pts: number; quota: QuotaEntry }[] } {
  const topLeagues = LEAGUES.filter((l) => !l.isSecondDiv);
  const sorted = [...topLeagues].sort((a, b) => {
    const pa = seasonPoints[a.id] ?? 0, pb = seasonPoints[b.id] ?? 0;
    if (pb !== pa) return pb - pa;
    const qa = prevQuotas[a.id] ?? { ucl: a.ucl, uel: a.uel, uecl: a.uecl };
    const qb = prevQuotas[b.id] ?? { ucl: b.ucl, uel: b.uel, uecl: b.uecl };
    return (qb.ucl * 100 + qb.uel * 10 + qb.uecl) - (qa.ucl * 100 + qa.uel * 10 + qa.uecl);
  });

  const nextQuotas: Record<string, QuotaEntry> = {};
  LEAGUES.filter((l) => l.isSecondDiv).forEach((l) => { nextQuotas[l.id] = { ucl: 0, uel: 0, uecl: 0 }; });

  const ranking = sorted.map((league, idx) => {
    const quota = idx < QUOTA_TIERS_23.length ? { ...QUOTA_TIERS_23[idx] } : { ucl: 0, uel: 0, uecl: 0 };
    nextQuotas[league.id] = { ...quota };
    return { league, pts: +(seasonPoints[league.id] ?? 0).toFixed(2), quota };
  });
  return { nextQuotas, ranking };
}

function computeNextSeasonQuotas(
  upcomingSeason: number,
  coeffHistory: Record<number, Record<string, number>>,
  currentQuotas: Record<string, QuotaEntry>
): Record<string, QuotaEntry> {
  if (upcomingSeason <= 1) {
    return season1LeagueQuotas();
  }
  if (upcomingSeason === 2) {
    return { ...currentQuotas };
  }
  const sourceSeason = upcomingSeason - 2;
  const sourcePoints = coeffHistory[sourceSeason] || emptyCountryPoints();
  return redistributeQuotasFromPoints(sourcePoints, currentQuotas).nextQuotas;
}

function pickEuroRivalSeeds(
  cup: CupType,
  myLeagueId: string,
  excludeNames: string[],
  count: number,
  fixedSeason1 = false,
  seedOverrides?: Record<string, TeamSeed[]>
): TeamSeed[] {
  if (fixedSeason1) {
    const fixedPool = SEASON_1_POOL_BY_CUP[cup]
      .filter((x) => !excludeNames.includes(x.name))
      .map((x) => ({ name: x.name, rating: x.rating }));
    return shuffle(fixedPool).slice(0, count);
  }
  const meta = CUP_META[cup];
  const allOther = LEAGUES.filter((l) => l.id !== myLeagueId && !l.isSecondDiv)
    .flatMap((l) => seedOverrides?.[l.id] || l.teams)
    .filter((s) => !excludeNames.includes(s.name));
  const tier = allOther.filter((s) => s.rating >= meta.minR && s.rating <= meta.maxR);
  const source = tier.length >= count ? tier : allOther;
  return shuffle(source).slice(0, count);
}

function createEuro(
  cup: CupType,
  myLeagueId: string,
  myTeamId: string,
  fixedSeason1 = false,
  myTeamName?: string,
  seedOverrides?: Record<string, TeamSeed[]>
): EuroState {
  const exclude = myTeamName ? [myTeamName] : [];
  const rivalSeeds = pickEuroRivalSeeds(cup, myLeagueId, exclude, 35, fixedSeason1, seedOverrides);
  const rivals = rivalSeeds.map((seed, i) => generateTeam(`eu-${uid()}-${i}`, seed));
  const leagueIds = [myTeamId, ...rivals.map((r) => r.id)];
  const leagueMatches: Match[] = [];
  const shuffled = shuffle(leagueIds);
  const totalTeams = shuffled.length;
  const leagueWeeks = [2, 4, 6, 8, 10, 12, 13, 14];

  for (let r = 0; r < 8; r++) {
    const week = leagueWeeks[r];
    for (let i = 0; i < totalTeams / 2; i++) {
      const home = shuffled[(i + r) % totalTeams];
      const away = shuffled[(totalTeams - 1 - i + r) % totalTeams];
      if (home !== away) {
        leagueMatches.push({ week, home: r % 2 === 0 ? home : away, away: r % 2 === 0 ? away : home, stage: 'Lig', round: r });
      }
    }
  }
  return { cup, rivals, leagueIds, leagueMatches, knockout: [], eliminated: false, champion: false };
}

function euroLeagueTable(euro: EuroState, allTeams: Team[]): Row[] {
  const map = new Map<string, Row>();
  const getName = (id: string) => allTeams.find((t) => t.id === id)?.name || euro.rivals.find((r) => r.id === id)?.name || id;
  for (const id of euro.leagueIds) map.set(id, { teamId: id, name: getName(id), p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, gd: 0, pts: 0 });
  for (const m of euro.leagueMatches) {
    if (m.hg === undefined || m.ag === undefined) continue;
    const h = map.get(m.home), a = map.get(m.away);
    if (h) {
      h.p += 1; h.gf += m.hg; h.ga += m.ag; h.gd = h.gf - h.ga;
      if (m.hg > m.ag) { h.w += 1; h.pts += 3; } else if (m.hg === m.ag) { h.d += 1; h.pts += 1; } else { h.l += 1; }
    }
    if (a) {
      a.p += 1; a.gf += m.ag; a.ga += m.hg; a.gd = a.gf - a.ga;
      if (m.ag > m.hg) { a.w += 1; a.pts += 3; } else if (m.ag === m.hg) { a.d += 1; a.pts += 1; } else { a.l += 1; }
    }
  }
  return Array.from(map.values()).sort((x, y) => y.pts - x.pts || y.gd - x.gd || y.gf - x.gf || x.name.localeCompare(y.name));
}

// Ulusal kupa havuzu: seçilen ülkenin diğer tüm ligleri (örn. Süper Lig + 1. Lig)
function countryCupPool(
  league: League,
  seedsById?: Record<string, TeamSeed[]>,
  worldTeams?: Team[],
  worldLeagues?: Record<string, WorldLeagueSnapshot>
): TeamSeed[] {
  const same = LEAGUES.filter((l) => l.country === league.country && l.id !== league.id);
  if (!same.length) return [...(league.secondDiv || [])];
  const out: TeamSeed[] = [];
  same.forEach((l) => {
    const rows = worldLeagues?.[l.id]?.rows;
    const seeds = seedsById?.[l.id] || l.teams;
    const names = rows && rows.length ? rows.map((r) => r.name) : seeds.map((sd) => sd.name);
    names.forEach((nm) => {
      const tm = worldTeams?.find((x) => x.name === nm);
      const seedR = [...seeds, ...l.teams].find((sd) => sd.name === nm)?.rating;
      out.push({ name: nm, rating: tm?.rating ?? seedR ?? 62 });
    });
  });
  return out;
}

function drawDomesticOpponent(
  stage: DomStage,
  teams: Team[],
  pool: TeamSeed[],
  myTeamId: string,
  usedIds: string[],
  usedExtraNames: string[] = []
): { oppId: string; extra?: Team } {
  type Cand = { team?: Team; seed?: TeamSeed; rating: number };
  const cands: Cand[] = [
    ...teams.filter((tm) => tm.id !== myTeamId && !usedIds.includes(tm.id)).map((tm) => ({ team: tm, rating: tm.rating })),
    ...pool.filter((sd) => !usedExtraNames.includes(sd.name) && !teams.some((tm) => tm.name === sd.name)).map((sd) => ({ seed: sd, rating: sd.rating })),
  ];
  const sorted = [...cands].sort((a, b) => b.rating - a.rating);
  const sliceSize = stage === 'Final' ? Math.min(4, sorted.length)
    : stage === 'Yarı Final' ? Math.min(7, sorted.length)
    : stage === 'Çeyrek Final' ? Math.max(1, Math.round(sorted.length * 0.6))
    : sorted.length;
  const chosen = pick(sorted.slice(0, Math.max(1, sliceSize)));
  if (chosen.team) return { oppId: chosen.team.id };
  const extra = generateTeam(`cup-ext-${uid()}`, chosen.seed!);
  return { oppId: extra.id, extra };
}

function makeTwoLegTie(stage: EuroStage | DomStage, weeks: number[], firstHomeId: string, firstAwayId: string): Match[] {
  if (weeks.length === 1) return [{ week: weeks[0], home: firstHomeId, away: firstAwayId, stage }];
  return [
    { week: weeks[0], home: firstHomeId, away: firstAwayId, stage, leg: 1 },
    { week: weeks[1], home: firstAwayId, away: firstHomeId, stage, leg: 2 },
  ];
}

function createDomesticCup(league: League, teams: Team[], pool: TeamSeed[], myTeamId: string): DomesticCupState {
  const { oppId, extra } = drawDomesticOpponent('Son 16', teams, pool, myTeamId, [], []);
  const iHostFirst = Math.random() < 0.5;
  return {
    name: league.cupName,
    extraTeams: extra ? [extra] : [],
    matches: makeTwoLegTie('Son 16', DOM_WEEKS['Son 16'], iHostFirst ? myTeamId : oppId, iHostFirst ? oppId : myTeamId),
    usedOppIds: [oppId],
    eliminated: false,
    champion: false,
  };
}

const poisson = (lambda: number) => {
  const L = Math.exp(-lambda);
  let k = 0, p = 1;
  do { k++; p *= Math.random(); } while (p > L);
  return k - 1;
};

// ---------- VERİ BANKASI: DİĞER LİGLERİN CANLI PUAN TABLOSU & GOL/ASİST MOTORU ----------
function createInitialWorldLeagues(
  allWorldTeams: Team[],
  myLeagueId: string,
  seedOverrides?: Record<string, TeamSeed[]>
): Record<string, WorldLeagueSnapshot> {
  const out: Record<string, WorldLeagueSnapshot> = {};
  LEAGUES.forEach((lg) => {
    if (lg.id === myLeagueId) return;
    const activeSeeds = seedOverrides?.[lg.id] || lg.teams;
    const rows: Row[] = activeSeeds.map((seed, idx) => ({
      teamId: `${lg.id}-${idx}`,
      name: seed.name,
      p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, gd: 0, pts: 0,
    }));
    const leagueTeams = allWorldTeams.filter((tm) => tm.id.startsWith(`${lg.id}-`));
    const topStats: WorldLeaguePlayerStat[] = [];
    leagueTeams.forEach((tm) => {
      tm.players.forEach((pl) => {
        if (pl.pos !== 'KL') {
          topStats.push({ id: pl.id, name: pl.name, teamName: tm.name, pos: pl.pos, goals: 0, assists: 0 });
        }
      });
    });
    out[lg.id] = { leagueId: lg.id, rows, topStats, weekSimulated: 0 };
  });
  return out;
}

function roundRobinPairs(ids: string[], week: number): [string, string][] {
  const arr = [...ids].sort();
  if (arr.length % 2) arr.push('__bye');
  const m = arr.length;
  const rounds = Math.max(1, m - 1);
  const r = week % rounds;
  const second = Math.floor(week / rounds) % 2 === 1;
  const rest = arr.slice(1);
  const rot = rest.map((_, i) => rest[(i - r + rest.length * 4) % rest.length]);
  const list = [arr[0], ...rot];
  const out: [string, string][] = [];
  for (let i = 0; i < m / 2; i++) {
    const x = list[i];
    const y = list[m - 1 - i];
    if (x === '__bye' || y === '__bye') continue;
    const flip = (i === 0 ? r % 2 === 0 : i % 2 === 1) !== second;
    out.push(flip ? [x, y] : [y, x]);
  }
  return out;
}

function advanceWorldLeaguesWeek(
  prev: Record<string, WorldLeagueSnapshot> | undefined,
  allWorldTeams: Team[],
  myLeagueId: string,
  targetWeek: number,
  seedOverrides?: Record<string, TeamSeed[]>
): Record<string, WorldLeagueSnapshot> {
  const base = prev && Object.keys(prev).length ? { ...prev } : createInitialWorldLeagues(allWorldTeams, myLeagueId, seedOverrides);
  const next: Record<string, WorldLeagueSnapshot> = {};
  const teamById = new Map<string, Team>();
  const teamByName = new Map<string, Team>();
  allWorldTeams.forEach((tm) => { teamById.set(tm.id, tm); teamByName.set(tm.name, tm); });

  LEAGUES.forEach((lg) => {
    if (lg.id === myLeagueId) return;
    const activeSeeds = seedOverrides?.[lg.id] || lg.teams;
    const snap = base[lg.id] || createInitialWorldLeagues(allWorldTeams, myLeagueId, seedOverrides)[lg.id];
    const maxW = Math.max(1, (activeSeeds.length - 1) * 2);
    if (!snap || snap.weekSimulated >= Math.min(targetWeek, maxW)) {
      if (snap) next[lg.id] = snap;
      return;
    }

    const rows = snap.rows.map((r) => ({ ...r }));
    const rowById = new Map<string, Row>();
    rows.forEach((r) => rowById.set(r.teamId, r));
    const statsMap = new Map<string, WorldLeaguePlayerStat>();
    snap.topStats.forEach((st) => statsMap.set(st.id, { ...st }));
    const results = [...(snap.results || [])];

    // Güncel kadrolara göre oyuncu havuzu (transferler yansısın)
    const poolByTeam = new Map<string, WorldLeaguePlayerStat[]>();
    const strengthById = new Map<string, number>();
    rows.forEach((r, idx) => {
      const seedIdx = Number(r.teamId.split('-').pop());
      const seedR = activeSeeds[Number.isFinite(seedIdx) ? seedIdx : idx]?.rating ?? 70;
      const tm = teamByName.get(r.name) || teamById.get(r.teamId);
      strengthById.set(r.teamId, tm && tm.players.length >= 11 ? tm.rating : seedR);
      const arr: WorldLeaguePlayerStat[] = [];
      (tm?.players || []).forEach((pl) => {
        if (pl.pos === 'KL') return;
        let st = statsMap.get(pl.id);
        if (!st) { st = { id: pl.id, name: pl.name, teamName: r.name, pos: pl.pos, goals: 0, assists: 0 }; statsMap.set(pl.id, st); }
        else st.teamName = r.name;
        arr.push(st);
      });
      poolByTeam.set(r.teamId, arr);
    });

    const from = snap.weekSimulated;
    const to = Math.min(targetWeek, maxW);
    for (let w = from; w < to; w++) {
      const pairs = roundRobinPairs(rows.map((r) => r.teamId), w);
      pairs.forEach(([hid, aid]) => {
        const h = rowById.get(hid);
        const a = rowById.get(aid);
        if (!h || !a) return;
        const hr = strengthById.get(hid) || 70;
        const ar = strengthById.get(aid) || 70;
        const diff = (hr - ar) / 11;
        const hg = poisson(clamp(1.42 * Math.exp(diff * 0.48), 0.35, 3.6));
        const ag = poisson(clamp(1.12 * Math.exp(-diff * 0.48), 0.3, 3.3));

        h.p += 1; a.p += 1;
        h.gf += hg; h.ga += ag; h.gd = h.gf - h.ga;
        a.gf += ag; a.ga += hg; a.gd = a.gf - a.ga;
        if (hg > ag) { h.w += 1; h.pts += 3; a.l += 1; }
        else if (hg < ag) { a.w += 1; a.pts += 3; h.l += 1; }
        else { h.d += 1; a.d += 1; h.pts += 1; a.pts += 1; }
        results.push({ week: w, home: h.name, away: a.name, hg, ag });

        const creditTeam = (teamId: string, goalsScored: number) => {
          const pool = poolByTeam.get(teamId);
          if (!pool || !pool.length) return;
          const attackers = pool.filter((x) => x.pos === 'ST' || x.pos === 'SĞK' || x.pos === 'SLK' || x.pos === 'OO');
          const creators = pool.filter((x) => x.pos === 'OO' || x.pos === 'MO' || x.pos === 'SĞK' || x.pos === 'SLK' || x.pos === 'SĞB' || x.pos === 'SLB');
          for (let gIdx = 0; gIdx < goalsScored; gIdx++) {
            if (Math.random() < 0.035) continue; // kendi kalesine gol: kimseye yazılmaz
            const sc = attackers.length && Math.random() < 0.78 ? pick(attackers) : pick(pool);
            sc.goals += 1;
            if (Math.random() < 0.75) {
              const asCands = (creators.length ? creators : pool).filter((x) => x.id !== sc.id);
              if (asCands.length) pick(asCands).assists += 1;
            }
          }
        };
        creditTeam(hid, hg);
        creditTeam(aid, ag);
      });
    }

    rows.sort((x, y) => y.pts - x.pts || y.gd - x.gd || y.gf - x.gf || x.name.localeCompare(y.name));
    next[lg.id] = {
      leagueId: lg.id,
      rows,
      topStats: Array.from(statsMap.values()),
      weekSimulated: to,
      results: results.slice(-120),
    };
  });

  return next;
}

// ---------- GERÇEK FORMATTA DÜNYA KUPASI (48 TAKIM) & AVRUPA ŞAMPİYONASI (24 TAKIM) ----------
const NATIONS_POOL: NationTeam[] = [
  { id: 'nat-esp', countryKey: 'İspanya', flag: '🇪🇸', rating: 89, confed: 'UEFA' },
  { id: 'nat-fra', countryKey: 'Fransa', flag: '🇫🇷', rating: 88, confed: 'UEFA' },
  { id: 'nat-eng', countryKey: 'İngiltere', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', rating: 87, confed: 'UEFA' },
  { id: 'nat-ger', countryKey: 'Almanya', flag: '🇩🇪', rating: 86, confed: 'UEFA' },
  { id: 'nat-por', countryKey: 'Portekiz', flag: '🇵🇹', rating: 86, confed: 'UEFA' },
  { id: 'nat-ned', countryKey: 'Hollanda', flag: '🇳🇱', rating: 85, confed: 'UEFA' },
  { id: 'nat-ita', countryKey: 'İtalya', flag: '🇮🇹', rating: 84, confed: 'UEFA' },
  { id: 'nat-bel', countryKey: 'Belçika', flag: '🇧🇪', rating: 83, confed: 'UEFA' },
  { id: 'nat-cro', countryKey: 'Hırvatistan', flag: '🇭🇷', rating: 82, confed: 'UEFA' },
  { id: 'nat-tur', countryKey: 'Türkiye', flag: '🇹🇷', rating: 82, confed: 'UEFA' },
  { id: 'nat-sui', countryKey: 'İsviçre', flag: '🇨🇭', rating: 81, confed: 'UEFA' },
  { id: 'nat-den', countryKey: 'Danimarka', flag: '🇩🇰', rating: 81, confed: 'UEFA' },
  { id: 'nat-aut', countryKey: 'Avusturya', flag: '🇦🇹', rating: 80, confed: 'UEFA' },
  { id: 'nat-nor', countryKey: 'Norveç', flag: '🇳🇴', rating: 80, confed: 'UEFA' },
  { id: 'nat-ukr', countryKey: 'Ukrayna', flag: '🇺🇦', rating: 79, confed: 'UEFA' },
  { id: 'nat-pol', countryKey: 'Polonya', flag: '🇵🇱', rating: 79, confed: 'UEFA' },
  { id: 'nat-swe', countryKey: 'İsveç', flag: '🇸🇪', rating: 79, confed: 'UEFA' },
  { id: 'nat-srb', countryKey: 'Sırbistan', flag: '🇷🇸', rating: 79, confed: 'UEFA' },
  { id: 'nat-cze', countryKey: 'Çekya', flag: '🇨🇿', rating: 78, confed: 'UEFA' },
  { id: 'nat-hun', countryKey: 'Macaristan', flag: '🇭🇺', rating: 78, confed: 'UEFA' },
  { id: 'nat-sco', countryKey: 'İskoçya', flag: '🏴󠁧󠁢󠁳󠁣󠁴󠁿', rating: 78, confed: 'UEFA' },
  { id: 'nat-gre', countryKey: 'Yunanistan', flag: '🇬🇷', rating: 78, confed: 'UEFA' },
  { id: 'nat-rou', countryKey: 'Romanya', flag: '🇷🇴', rating: 77, confed: 'UEFA' },
  { id: 'nat-svk', countryKey: 'Slovakya', flag: '🇸🇰', rating: 77, confed: 'UEFA' },
  { id: 'nat-wal', countryKey: 'Galler', flag: '🏴󠁧󠁢󠁷󠁬󠁳󠁿', rating: 77, confed: 'UEFA' },
  { id: 'nat-svn', countryKey: 'Slovenya', flag: '🇸🇮', rating: 76, confed: 'UEFA' },
  { id: 'nat-geo', countryKey: 'Gürcistan', flag: '🇬🇪', rating: 76, confed: 'UEFA' },
  { id: 'nat-alb', countryKey: 'Arnavutluk', flag: '🇦🇱', rating: 75, confed: 'UEFA' },
  { id: 'nat-irl', countryKey: 'İrlanda', flag: '🇮🇪', rating: 75, confed: 'UEFA' },
  { id: 'nat-bih', countryKey: 'Bosna-Hersek', flag: '🇧🇦', rating: 74, confed: 'UEFA' },
  { id: 'nat-fin', countryKey: 'Finlandiya', flag: '🇫🇮', rating: 74, confed: 'UEFA' },
  { id: 'nat-isl', countryKey: 'İzlanda', flag: '🇮🇸', rating: 73, confed: 'UEFA' },
  { id: 'nat-arg', countryKey: 'Arjantin', flag: '🇦🇷', rating: 89, confed: 'CONMEBOL' },
  { id: 'nat-bra', countryKey: 'Brezilya', flag: '🇧🇷', rating: 87, confed: 'CONMEBOL' },
  { id: 'nat-uru', countryKey: 'Uruguay', flag: '🇺🇾', rating: 84, confed: 'CONMEBOL' },
  { id: 'nat-col', countryKey: 'Kolombiya', flag: '🇨🇴', rating: 83, confed: 'CONMEBOL' },
  { id: 'nat-ecu', countryKey: 'Ekvador', flag: '🇪🇨', rating: 80, confed: 'CONMEBOL' },
  { id: 'nat-par', countryKey: 'Paraguay', flag: '🇵🇾', rating: 77, confed: 'CONMEBOL' },
  { id: 'nat-chi', countryKey: 'Şili', flag: '🇨🇱', rating: 77, confed: 'CONMEBOL' },
  { id: 'nat-ven', countryKey: 'Venezuela', flag: '🇻🇪', rating: 76, confed: 'CONMEBOL' },
  { id: 'nat-per', countryKey: 'Peru', flag: '🇵🇪', rating: 75, confed: 'CONMEBOL' },
  { id: 'nat-usa', countryKey: 'ABD', flag: '🇺🇸', rating: 81, confed: 'CONCACAF' },
  { id: 'nat-mex', countryKey: 'Meksika', flag: '🇲🇽', rating: 80, confed: 'CONCACAF' },
  { id: 'nat-can', countryKey: 'Kanada', flag: '🇨🇦', rating: 79, confed: 'CONCACAF' },
  { id: 'nat-pan', countryKey: 'Panama', flag: '🇵🇦', rating: 75, confed: 'CONCACAF' },
  { id: 'nat-crc', countryKey: 'Kosta Rika', flag: '🇨🇷', rating: 75, confed: 'CONCACAF' },
  { id: 'nat-jam', countryKey: 'Jamaika', flag: '🇯🇲', rating: 74, confed: 'CONCACAF' },
  { id: 'nat-mar', countryKey: 'Fas', flag: '🇲🇦', rating: 84, confed: 'CAF' },
  { id: 'nat-sen', countryKey: 'Senegal', flag: '🇸🇳', rating: 81, confed: 'CAF' },
  { id: 'nat-egy', countryKey: 'Mısır', flag: '🇪🇬', rating: 80, confed: 'CAF' },
  { id: 'nat-nga', countryKey: 'Nijerya', flag: '🇳🇬', rating: 80, confed: 'CAF' },
  { id: 'nat-civ', countryKey: 'Fildişi Sahili', flag: '🇨🇮', rating: 80, confed: 'CAF' },
  { id: 'nat-alg', countryKey: 'Cezayir', flag: '🇩🇿', rating: 79, confed: 'CAF' },
  { id: 'nat-cmr', countryKey: 'Kamerun', flag: '🇨🇲', rating: 78, confed: 'CAF' },
  { id: 'nat-tun', countryKey: 'Tunus', flag: '🇹🇳', rating: 77, confed: 'CAF' },
  { id: 'nat-mli', countryKey: 'Mali', flag: '🇲🇱', rating: 76, confed: 'CAF' },
  { id: 'nat-gha', countryKey: 'Gana', flag: '🇬🇭', rating: 76, confed: 'CAF' },
  { id: 'nat-rsa', countryKey: 'Güney Afrika', flag: '🇿🇦', rating: 75, confed: 'CAF' },
  { id: 'nat-jpn', countryKey: 'Japonya', flag: '🇯🇵', rating: 82, confed: 'AFC' },
  { id: 'nat-kor', countryKey: 'Güney Kore', flag: '🇰🇷', rating: 80, confed: 'AFC' },
  { id: 'nat-irn', countryKey: 'İran', flag: '🇮🇷', rating: 79, confed: 'AFC' },
  { id: 'nat-aus', countryKey: 'Avustralya', flag: '🇦🇺', rating: 78, confed: 'AFC' },
  { id: 'nat-ksa', countryKey: 'Suudi Arabistan', flag: '🇸🇦', rating: 76, confed: 'AFC' },
  { id: 'nat-qat', countryKey: 'Katar', flag: '🇶🇦', rating: 75, confed: 'AFC' },
  { id: 'nat-uzb', countryKey: 'Özbekistan', flag: '🇺🇿', rating: 75, confed: 'AFC' },
  { id: 'nat-irq', countryKey: 'Irak', flag: '🇮🇶', rating: 74, confed: 'AFC' },
  { id: 'nat-ple', countryKey: 'Filistin', flag: '🇵🇸', rating: 75, confed: 'AFC' },
  { id: 'nat-nzl', countryKey: 'Yeni Zelanda', flag: '🇳🇿', rating: 73, confed: 'OFC' },
];

const NATION_BY_ID = new Map<string, NationTeam>(NATIONS_POOL.map((n) => [n.id, n]));
const ALPHA_GROUPS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P'];

function seasonEndYear(season: number): number {
  return 2026 + season;
}

function cycleForSeason(season: number): { activeKind: IntlKind; targetYear: number } {
  const endY = seasonEndYear(season);
  const targetYear = endY % 2 === 0 ? endY : endY + 1;
  const activeKind: IntlKind = targetYear % 4 === 0 ? 'EURO' : 'WC';
  return { activeKind, targetYear };
}

function buildQualifyingSchedule(kind: IntlKind, targetYear: number): {
  qualGroups: Record<string, string[]>;
  qualMatches: QualMatch[];
  totalQualMds: number;
} {
  const rawPool = kind === 'EURO'
    ? NATIONS_POOL.filter((n) => n.confed === 'UEFA')
    : NATIONS_POOL;

  const groupCount = kind === 'EURO' ? 8 : 16;
  const needed = groupCount * 4;
  const sorted = [...rawPool].sort((a, b) => b.rating - a.rating).slice(0, needed);
  const pot1 = shuffle(sorted.slice(0, groupCount));
  const pot2 = shuffle(sorted.slice(groupCount, groupCount * 2));
  const pot3 = shuffle(sorted.slice(groupCount * 2, groupCount * 3));
  const pot4 = shuffle(sorted.slice(groupCount * 3, groupCount * 4));

  const groupKeys = ALPHA_GROUPS.slice(0, groupCount);
  const qualGroups: Record<string, string[]> = {};
  groupKeys.forEach((grp, idx) => {
    qualGroups[grp] = [pot1[idx].id, pot2[idx].id, pot3[idx].id, pot4[idx].id];
  });

  const roundPairs: [number, number][][] = [
    [[0, 1], [2, 3]],
    [[0, 2], [1, 3]],
    [[0, 3], [1, 2]],
    [[1, 0], [3, 2]],
    [[2, 0], [3, 1]],
    [[3, 0], [2, 1]],
  ];

  const qualMatches: QualMatch[] = [];
  groupKeys.forEach((grp) => {
    const ids = qualGroups[grp];
    roundPairs.forEach((rd, mdIdx) => {
      rd.forEach(([i, j], mIdx) => {
        qualMatches.push({
          id: `qm-${kind}-${targetYear}-${grp}-${mdIdx}-${mIdx}`,
          md: mdIdx + 1,
          group: grp,
          home: ids[i],
          away: ids[j],
        });
      });
    });
  });

  return { qualGroups, qualMatches, totalQualMds: 6 };
}

function createInitialIntlCycle(season: number, prev?: IntlCycleState): IntlCycleState {
  const { activeKind, targetYear } = cycleForSeason(season);
  const { qualGroups, qualMatches, totalQualMds } = buildQualifyingSchedule(activeKind, targetYear);
  return {
    activeKind,
    targetYear,
    qualGroups,
    qualMatches,
    qualMdPlayed: 0,
    totalQualMds,
    euroHistory: prev?.euroHistory || [],
    wcHistory: prev?.wcHistory || [],
    callupReports: prev?.callupReports || [],
    playedBreakWeeks: [],
  };
}

function hydrateIntlCycle(raw: any, season: number): IntlCycleState {
  if (!raw || !raw.qualGroups || !Array.isArray(raw.qualMatches)) {
    return createInitialIntlCycle(season);
  }
  const activeKind: IntlKind = raw.activeKind === 'WC' ? 'WC' : 'EURO';
  const expectedGroups = activeKind === 'EURO' ? 8 : 16;
  const currentGroupKeys = Object.keys(raw.qualGroups || {});
  if (currentGroupKeys.length < expectedGroups) {
    const fresh = createInitialIntlCycle(season);
    return {
      ...fresh,
      euroHistory: Array.isArray(raw.euroHistory) ? raw.euroHistory : [],
      wcHistory: Array.isArray(raw.wcHistory) ? raw.wcHistory : [],
      callupReports: Array.isArray(raw.callupReports) ? raw.callupReports : [],
    };
  }
  return {
    activeKind,
    targetYear: typeof raw.targetYear === 'number' ? raw.targetYear : cycleForSeason(season).targetYear,
    qualGroups: raw.qualGroups,
    qualMatches: raw.qualMatches,
    qualMdPlayed: typeof raw.qualMdPlayed === 'number' ? raw.qualMdPlayed : 0,
    totalQualMds: typeof raw.totalQualMds === 'number' ? raw.totalQualMds : 6,
    euroHistory: Array.isArray(raw.euroHistory) ? raw.euroHistory : [],
    wcHistory: Array.isArray(raw.wcHistory) ? raw.wcHistory : [],
    callupReports: Array.isArray(raw.callupReports) ? raw.callupReports : [],
    playedBreakWeeks: Array.isArray(raw.playedBreakWeeks) ? raw.playedBreakWeeks : [],
  };
}

function buildQualTable(teamIds: string[], matches: QualMatch[], group: string): QualRow[] {
  const map = new Map<string, QualRow>();
  teamIds.forEach((id) => map.set(id, { teamId: id, group, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, gd: 0, pts: 0 }));

  matches
    .filter((m) => m.group === group && m.hg !== undefined && m.ag !== undefined)
    .forEach((m) => {
      const h = map.get(m.home), a = map.get(m.away);
      if (!h || !a) return;
      h.p += 1; a.p += 1;
      h.gf += m.hg!; h.ga += m.ag!; h.gd = h.gf - h.ga;
      a.gf += m.ag!; a.ga += m.hg!; a.gd = a.gf - a.ga;
      if (m.hg! > m.ag!) { h.w += 1; h.pts += 3; a.l += 1; }
      else if (m.hg! < m.ag!) { a.w += 1; a.pts += 3; h.l += 1; }
      else { h.d += 1; a.d += 1; h.pts += 1; a.pts += 1; }
    });

  return Array.from(map.values()).sort((x, y) => y.pts - x.pts || y.gd - x.gd || y.gf - x.gf || x.teamId.localeCompare(y.teamId));
}

function simNationMatch(homeId: string, awayId: string, knockout = false): { hg: number; ag: number; penH?: number; penA?: number } {
  const h = NATION_BY_ID.get(homeId);
  const a = NATION_BY_ID.get(awayId);
  const diff = ((h?.rating || 78) - (a?.rating || 78)) / 10;
  const hg = poisson(clamp(1.38 * Math.exp(diff * 0.45), 0.3, 3.6));
  const ag = poisson(clamp(1.18 * Math.exp(-diff * 0.45), 0.3, 3.4));
  let penH: number | undefined, penA: number | undefined;
  if (knockout && hg === ag) {
    penH = rnd(3, 5);
    penA = rnd(3, 5);
    while (penH === penA) {
      if (Math.random() < 0.5) penH += 1;
      else penA += 1;
    }
  }
  return { hg, ag, penH, penA };
}

function resolvePlayerNation(player: Player, clubCountry: string): NationTeam {
  if (player.nationKey) {
    const matched = NATIONS_POOL.find((n) => n.countryKey === player.nationKey);
    if (matched) return matched;
    if (COUNTRY_FLAGS[player.nationKey]) {
      return { id: `nat-${hashStr(player.nationKey)}`, countryKey: player.nationKey, flag: COUNTRY_FLAGS[player.nationKey], rating: 72, confed: 'UEFA' };
    }
  }
  const sameCountry = NATIONS_POOL.find((n) => n.countryKey === clubCountry);
  if (sameCountry && hashStr(player.id) % 10 < 5) return sameCountry;
  return NATIONS_POOL[hashStr(`${player.id}-${player.name}`) % NATIONS_POOL.length];
}

function isEligibleForNationalCallup(p: Player, week: number): boolean {
  if (p.inj > 0) return false;
  const scoreContribs = (p.goals || 0) + (p.assists || 0);
  const appsCount = p.apps || 0;
  const formVal = p.form ?? 5;

  if (p.rating >= 80) {
    if (formVal < 4.0) return false;
    if (week >= 4 && appsCount === 0) return false;
    return true;
  }

  if (p.rating >= 75) {
    const hasRegularApps = week < 3 ? appsCount >= 0 : appsCount >= Math.max(2, Math.floor(week * 0.45));
    return hasRegularApps && formVal >= 5.5;
  }

  const highScoreContrib = scoreContribs >= 4 || (appsCount > 0 && scoreContribs / appsCount >= 0.45 && scoreContribs >= 2);
  return highScoreContrib && formVal >= 6.2;
}

function generateCallupReportsForWindow(
  myTeam: Team,
  clubCountry: string,
  season: number,
  week: number,
  eventLabel: string,
  matchesCount: number,
  lang: LangCode,
  recentQualMatches?: QualMatch[]
): { updatedPlayers: Player[]; reports: IntlCallupReport[]; news: string[] } {
  const eligible = myTeam.players
    .filter((p) => isEligibleForNationalCallup(p, week))
    .map((p) => ({
      player: p,
      score: p.rating + (p.form - 5) * 2.2 + ((p.goals || 0) * 1.6 + (p.assists || 0) * 1.2),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 8);

  const reports: IntlCallupReport[] = [];
  const news: string[] = [];
  const reportByPlayer = new Map<string, { mins: number; g: number; a: number; apps: number }>();

  eligible.forEach(({ player }) => {
    const nat = resolvePlayerNation(player, clubCountry);
    const nationLabel = tCountryName(lang, nat.countryKey);
    let totalMins = 0, totalG = 0, totalA = 0, apps = 0;

    for (let m = 0; m < matchesCount; m++) {
      const qm = recentQualMatches?.find((x) => x.home === nat.id || x.away === nat.id);
      const oppId = qm
        ? (qm.home === nat.id ? qm.away : qm.home)
        : pick(NATIONS_POOL.filter((x) => x.id !== nat.id)).id;
      const oppNat = NATION_BY_ID.get(oppId) || pick(NATIONS_POOL.filter((x) => x.id !== nat.id));
      const oppLabel = tCountryName(lang, oppNat.countryKey);

      const simRes = qm && qm.hg !== undefined && qm.ag !== undefined
        ? { hg: qm.hg, ag: qm.ag }
        : simNationMatch(nat.id, oppNat.id, false);
      const scoreLine = `${simRes.hg}-${simRes.ag}`;

      const starterProb = clamp(0.55 + (player.rating - 75) * 0.04 + ((player.form ?? 5) - 5) * 0.05, 0.3, 0.95);
      const mins = Math.random() < starterProb ? rnd(70, 90) : rnd(20, 45);
      apps += 1;
      totalMins += mins;

      const isAttacker = player.pos === 'ST' || player.pos === 'SĞK' || player.pos === 'SLK' || player.pos === 'OO';
      const isMid = player.pos === 'MO' || player.pos === 'ÖL' || player.pos === 'SĞB' || player.pos === 'SLB';
      const goalProb = (isAttacker ? 0.36 : isMid ? 0.14 : player.pos === 'STP' ? 0.07 : 0.0) * (mins / 90);
      const astProb = (isAttacker ? 0.26 : isMid ? 0.24 : player.pos === 'STP' ? 0.05 : 0.01) * (mins / 90);

      let mGoals = 0;
      let mAssists = 0;
      if (Math.random() < goalProb) mGoals += Math.random() < 0.18 ? 2 : 1;
      if (Math.random() < astProb) mAssists += 1;

      totalG += mGoals;
      totalA += mAssists;

      const matchSummary = `${(nat.flag || '')} ${nationLabel} vs ${(oppNat.flag || '')} ${oppLabel} (${scoreLine}) • ${mins}' • ${mGoals} ${trText(lang, 'statGoals')} • ${mAssists} ${trText(lang, 'statAssists')}`;

      reports.push({
        id: `cr-${uid()}`,
        season,
        week,
        eventLabel,
        playerId: player.id,
        playerName: player.name,
        pos: player.pos,
        nationKey: nat.countryKey,
        nationFlag: nat.flag,
        opponentKey: oppNat.countryKey,
        opponentFlag: oppNat.flag,
        scoreLine,
        minutes: mins,
        goals: mGoals,
        assists: mAssists,
        matchSummary,
      });

      news.push(
        tNews(lang, 'intl_report', {
          flag: nat.flag,
          nation: `${nationLabel} vs ${(oppNat.flag || '')} ${oppLabel}`,
          player: player.name,
          label: eventLabel,
          summary: `${mins}' • ${mGoals}G • ${mAssists}A (${scoreLine})`,
        })
      );
    }

    if (apps > 0) {
      reportByPlayer.set(player.id, { mins: totalMins, g: totalG, a: totalA, apps });
    }
  });

  const updatedPlayers = myTeam.players.map((p) => {
    const r = reportByPlayer.get(p.id);
    if (!r) return p;
    return {
      ...p,
      intlApps: (p.intlApps || 0) + r.apps,
      intlGoals: (p.intlGoals || 0) + r.g,
      intlAssists: (p.intlAssists || 0) + r.a,
      intlMins: (p.intlMins || 0) + r.mins,
      morale: clamp(p.morale + (r.g + r.a > 0 ? 4 : 2), 40, 100),
      form: clamp(p.form + (r.g * 0.25 + r.a * 0.15), 1, 10),
    };
  });

  return { updatedPlayers, reports, news };
}

function simulateIntlBreakWindow(
  cycle: IntlCycleState,
  myTeam: Team,
  clubCountry: string,
  season: number,
  week: number,
  lang: LangCode
): { cycle: IntlCycleState; updatedPlayers: Player[]; news: string[] } {
  const nextMd = cycle.qualMdPlayed + 1;
  const news: string[] = [];
  const label =
    cycle.activeKind === 'EURO'
      ? `${trText(lang, 'dbEuroChamp')} ${cycle.targetYear}`
      : `${trText(lang, 'dbWorldCup')} ${cycle.targetYear}`;

  let nextMatches = cycle.qualMatches;
  let newMdPlayed = cycle.qualMdPlayed;
  let mdPlayedMatches: QualMatch[] = [];

  if (nextMd <= cycle.totalQualMds) {
    nextMatches = cycle.qualMatches.map((m) => {
      if (m.md !== nextMd || m.hg !== undefined) return m;
      const res = simNationMatch(m.home, m.away, false);
      const finishedMatch: QualMatch = { ...m, hg: res.hg, ag: res.ag };
      mdPlayedMatches.push(finishedMatch);
      return finishedMatch;
    });
    newMdPlayed = nextMd;
    news.push(tNews(lang, 'intl_done', { label, md: nextMd }));
  } else {
    news.push(tNews(lang, 'intl_friendly', {}));
  }

  const callup = generateCallupReportsForWindow(myTeam, clubCountry, season, week, label, 1, lang, mdPlayedMatches);
  const nextCycle: IntlCycleState = {
    ...cycle,
    qualMatches: nextMatches,
    qualMdPlayed: newMdPlayed,
    callupReports: [...callup.reports, ...cycle.callupReports].slice(0, 80),
    playedBreakWeeks: cycle.playedBreakWeeks.includes(week) ? cycle.playedBreakWeeks : [...cycle.playedBreakWeeks, week],
  };

  return { cycle: nextCycle, updatedPlayers: callup.updatedPlayers, news: [...callup.news, ...news] };
}

function runFinalsTournamentIfDue(
  cycle: IntlCycleState,
  myTeam: Team,
  clubCountry: string,
  endingSeason: number,
  lang: LangCode
): { cycle: IntlCycleState; updatedPlayers: Player[]; news: string[] } {
  const endYear = seasonEndYear(endingSeason);
  if (endYear < cycle.targetYear) {
    return { cycle: { ...cycle, playedBreakWeeks: [] }, updatedPlayers: myTeam.players, news: [] };
  }

  const completedQual = cycle.qualMatches.map((m) => {
    if (m.hg !== undefined) return m;
    const res = simNationMatch(m.home, m.away, false);
    return { ...m, hg: res.hg, ag: res.ag };
  });

  const finalSize = cycle.activeKind === 'EURO' ? 24 : 48;
  const finalGroupCount = cycle.activeKind === 'EURO' ? 6 : 12;
  const bestThirdsNeeded = cycle.activeKind === 'EURO' ? 4 : 8;

  const qualGroupKeys = Object.keys(cycle.qualGroups).sort();
  const qualified: string[] = [];
  const thirdPlacedQual: QualRow[] = [];

  qualGroupKeys.forEach((grp) => {
    const tbl = buildQualTable(cycle.qualGroups[grp] || [], completedQual, grp);
    tbl.slice(0, 2).forEach((r) => qualified.push(r.teamId));
    if (tbl[2]) thirdPlacedQual.push(tbl[2]);
  });

  thirdPlacedQual
    .sort((x, y) => y.pts - x.pts || y.gd - x.gd || y.gf - x.gf)
    .forEach((r) => {
      if (qualified.length < finalSize && !qualified.includes(r.teamId)) qualified.push(r.teamId);
    });

  const backupPool = cycle.activeKind === 'EURO'
    ? NATIONS_POOL.filter((n) => n.confed === 'UEFA')
    : NATIONS_POOL;
  for (const n of backupPool) {
    if (qualified.length >= finalSize) break;
    if (!qualified.includes(n.id)) qualified.push(n.id);
  }

  const rankedFinalists = [...qualified.slice(0, finalSize)].sort(
    (a, b) => (NATION_BY_ID.get(b)?.rating || 75) - (NATION_BY_ID.get(a)?.rating || 75)
  );
  const fGroupKeys = ALPHA_GROUPS.slice(0, finalGroupCount);
  const p1 = shuffle(rankedFinalists.slice(0, finalGroupCount));
  const p2 = shuffle(rankedFinalists.slice(finalGroupCount, finalGroupCount * 2));
  const p3 = shuffle(rankedFinalists.slice(finalGroupCount * 2, finalGroupCount * 3));
  const p4 = shuffle(rankedFinalists.slice(finalGroupCount * 3, finalGroupCount * 4));

  const groups: Record<string, QualRow[]> = {};
  const topTwoIds: string[] = [];
  const thirdRows: QualRow[] = [];

  fGroupKeys.forEach((grp, gIdx) => {
    const gIds = [p1[gIdx], p2[gIdx], p3[gIdx], p4[gIdx]];
    const gMatches: QualMatch[] = [];
    const pairs: [number, number][] = [[0, 1], [2, 3], [0, 2], [1, 3], [0, 3], [1, 2]];
    pairs.forEach(([i, j], mIdx) => {
      const res = simNationMatch(gIds[i], gIds[j], false);
      gMatches.push({ id: `fg-${grp}-${mIdx}`, md: 1, group: grp, home: gIds[i], away: gIds[j], hg: res.hg, ag: res.ag });
    });
    const table = buildQualTable(gIds, gMatches, grp);
    groups[grp] = table;
    topTwoIds.push(table[0].teamId, table[1].teamId);
    if (table[2]) thirdRows.push(table[2]);
  });

  const bestThirds = thirdRows
    .sort((x, y) => y.pts - x.pts || y.gd - x.gd || y.gf - x.gf)
    .slice(0, bestThirdsNeeded)
    .map((r) => r.teamId);

  const koWinner = (m: FinalMatch) => (m.hg > m.ag ? m.home : m.ag > m.hg ? m.away : (m.penH ?? 0) >= (m.penA ?? 0) ? m.home : m.away);
  const koLoser = (m: FinalMatch) => (koWinner(m) === m.home ? m.away : m.home);

  const playKoRound = (ids: string[], stage: IntlFinalStage, prefix: string): FinalMatch[] => {
    const out: FinalMatch[] = [];
    for (let i = 0; i + 1 < ids.length; i += 2) {
      out.push({ id: `${prefix}-${i / 2}`, stage, home: ids[i], away: ids[i + 1], ...simNationMatch(ids[i], ids[i + 1], true) });
    }
    return out;
  };

  let curPool = shuffle([...topTwoIds, ...bestThirds]);
  const knockout: FinalMatch[] = [];

  if (curPool.length === 32) {
    const r32 = playKoRound(curPool, 'Son 32', 'r32');
    knockout.push(...r32);
    curPool = r32.map(koWinner);
  }
  if (curPool.length === 16) {
    const r16 = playKoRound(curPool, 'Son 16', 'r16');
    knockout.push(...r16);
    curPool = r16.map(koWinner);
  }
  const qfs = playKoRound(curPool, 'Çeyrek Final', 'qf');
  knockout.push(...qfs);
  const sfs = playKoRound(qfs.map(koWinner), 'Yarı Final', 'sf');
  knockout.push(...sfs);
  const fin = playKoRound(sfs.map(koWinner), 'Final', 'fin')[0];
  knockout.push(fin);

  const championId = koWinner(fin);
  const runnerUpId = koLoser(fin);
  const edition: IntlFinalEdition = {
    kind: cycle.activeKind,
    year: cycle.targetYear,
    groups,
    knockout,
    championId,
    runnerUpId,
  };

  const champNat = NATION_BY_ID.get(championId);
  const runNat = NATION_BY_ID.get(runnerUpId);
  const tournLabel =
    cycle.activeKind === 'EURO'
      ? `${trText(lang, 'dbEuroChamp')} ${cycle.targetYear}`
      : `${trText(lang, 'dbWorldCup')} ${cycle.targetYear}`;

  const callup = generateCallupReportsForWindow(myTeam, clubCountry, endingSeason, 38, tournLabel, 2, lang);
  const champStr = `${(champNat?.flag || '')} ${tCountryName(lang, champNat?.countryKey || '')} (${fin.hg}-${fin.ag} vs ${tCountryName(lang, runNat?.countryKey || '')})`;
  const headline = tNews(lang, 'champ_win', { title: tournLabel.toUpperCase(), team: champStr, prize: '' });

  const nextEuroHistory = cycle.activeKind === 'EURO' ? [edition, ...cycle.euroHistory] : cycle.euroHistory;
  const nextWcHistory = cycle.activeKind === 'WC' ? [edition, ...cycle.wcHistory] : cycle.wcHistory;

  const nextKind: IntlKind = cycle.activeKind === 'EURO' ? 'WC' : 'EURO';
  const nextYear = cycle.targetYear + 2;
  const nextSchedule = buildQualifyingSchedule(nextKind, nextYear);

  return {
    cycle: {
      activeKind: nextKind,
      targetYear: nextYear,
      qualGroups: nextSchedule.qualGroups,
      qualMatches: nextSchedule.qualMatches,
      qualMdPlayed: 0,
      totalQualMds: nextSchedule.totalQualMds,
      euroHistory: nextEuroHistory,
      wcHistory: nextWcHistory,
      callupReports: [...callup.reports, ...cycle.callupReports].slice(0, 80),
      playedBreakWeeks: [],
    },
    updatedPlayers: callup.updatedPlayers,
    news: [headline, ...callup.news],
  };
}

// ---------- KULÜP EFSANELERİ & ÇOK ÇEŞİTLİ BASIN YORUM HAVUZU ----------
const CLUB_LEGENDS: Record<string, string[]> = {
  'Beşiktaş 1903 F.C.': ['Ricardo Quaresma', 'Atiba Hutchinson', 'Oğuzhan Özyakup', 'Süleyman Seba', 'Hakkı Yeten', 'Metin Tekin', 'Feyyaz Uçar'],
  'Galata 1905 F.C.': ['Metin Oktay', 'Gheorghe Hagi', 'Bülent Korkmaz', 'Fernando Muslera', 'Turgay Şeren', 'Wesley Sneijder', 'Hakan Şükür'],
  'Fener 1907 F.C.': ['Lefter Küçükandonyadis', 'Alex de Souza', 'Can Bartu', 'Rıdvan Dilmen', 'Volkan Demirel', 'Aykut Kocaman', 'Tuncay Şanlı'],
  'Trabzon 1967': ['Şenol Güneş', 'Hami Mandıralı', 'Özkan Sümer', 'Gökdeniz Karadeniz', 'Fatih Tekke', 'Ali Kemal Denizci', 'Ünal Karaman'],
  'Başakşehir F.C.': ['Edin Višća', 'Mahmut Tekdemir', 'Emre Belözoğlu', 'Volkan Babacan', 'Alexandru Epureanu'],
  'Samsun 1965 F.C.': ['Tanju Çolak', 'Ertuğrul Sağlam', 'Serkan Aykut', 'Celil Sağır', 'İlhan Mansız'],
  'Göztepe 1925 F.C.': ['Gürsel Aksel', 'Fevzi Zemzem', 'Ali Artuner', 'Nevzat Güzelırmak', 'Halil Akbunar'],
  'Dadaşlar 1968 F.C.': ['Kürşat Karakaş', 'Atilla Çelebi', 'Muzaffer Bilazer', 'Ari Rıza Salcı', 'Gabriel Obertan', 'Mert Nobre'],
  [ERZURUM_GENCLER_TEAM]: ['Burak Kurt', 'Gökhan Kar', 'Ahmet Arif Ün', 'Serhat Kolcu'],
  "Blue Manchester": ["Sergio Agüero", "David Silva", "Vincent Kompany", "Colin Bell", "Yaya Touré", "Kevin De Bruyne"],
  "North London Gunners": ["Thierry Henry", "Dennis Bergkamp", "Tony Adams", "Patrick Vieira", "Ian Wright", "Robert Pirès"],
  "Merseyside Reds": ["Steven Gerrard", "Kenny Dalglish", "Ian Rush", "Jamie Carragher", "John Barnes", "Graeme Souness"],
  "West London Blues": ["Frank Lampard", "Didier Drogba", "John Terry", "Petr Čech", "Gianfranco Zola", "Eden Hazard"],
  "Red Devils FC": ["Sir Bobby Charlton", "Eric Cantona", "Ryan Giggs", "Wayne Rooney", "Paul Scholes", "Roy Keane"],
  "North London Spurs": ["Jimmy Greaves", "Glenn Hoddle", "Ledley King", "Harry Kane", "Gareth Bale", "Ossie Ardiles"],
  "Black & White Castle": ["Alan Shearer", "Peter Beardsley", "Jackie Milburn", "Shay Given", "Les Ferdinand"],
  "Birmingham Lions": ["Paul McGrath", "Gordon Cowans", "Peter Withe", "Gareth Barry", "Dennis Mortimer", "Brian Little"],
  "South Coast Seagulls": ["Glenn Murray", "Bobby Zamora", "Steve Foster", "Gary Stevens", "Pascal Groß", "Lewis Dunk"],
  "South London Eagles": ["Ian Wright", "Mark Bright", "Jim Cannon", "Vince Hilaire", "Wilfried Zaha", "Nigel Martyn"],
  "AFC Cherry Grove": ["Steve Fletcher", "Ted MacDougall", "Eddie Howe", "Callum Wilson", "Simon Francis"],
  "Beehive FC": ["Jim Towers", "Ken Coote", "Kevin O'Connor", "Ivan Toney", "Bryan Mbeumo"],
  "Cottagers Whites": ["Johnny Haynes", "George Cohen", "Gordon Davies", "Louis Saha", "Brian McBride", "Clint Dempsey"],
  "Merseyside Blues": ["Dixie Dean", "Neville Southall", "Kevin Ratcliffe", "Duncan Ferguson", "Graeme Sharp", "Alan Ball"],
  "Sherwood Reds": ["Stuart Pearce", "John Robertson", "Kenny Burns", "Peter Shilton", "Garry Birtles", "Trevor Francis"],
  "Peacocks Whites": ["Billy Bremner", "Jack Charlton", "Norman Hunter", "Johnny Giles", "Eddie Gray", "Lucas Radebe"],
  "AFC Black Cats": ["Kevin Phillips", "Niall Quinn", "Charlie Hurley", "Bobby Gurney", "Jimmy Montgomery", "Raich Carter"],
  "Tractor Boys FC": ["Mick Mills", "Paul Mariner", "Terry Butcher", "Kevin Beattie", "Alan Brazil", "John Wark"],
  "Sky Blues FC": ["Dion Dublin", "Cyrille Regis", "Steve Ogrizovic", "Gary McAllister", "Ernie Hunt"],
  "AFC Tigers": ["Chris Chilton", "Ken Wagstaff", "Andy Davidson", "Dean Windass", "Nick Barmby"],
  "Leicester Foxes": ["Gary Lineker", "Emile Heskey", "Muzzy Izzet", "Jamie Vardy", "Kasper Schmeichel", "Steve Walsh"],
  "West Ham Hammers": ["Bobby Moore", "Geoff Hurst", "Martin Peters", "Billy Bonds", "Trevor Brooking", "Paolo Di Canio"],
  "Wolves Wanderers": ["Billy Wright", "Steve Bull", "Derek Dougan", "Peter Broadbent", "Kenny Hibbitt", "Bert Williams"],
  "Sheffield Blades": ["Alan Hodgkinson", "Tony Currie", "Joe Shaw", "Billy Gillespie", "Brian Deane", "Paul Stancliffe"],
  "Southampton Saints": ["Matt Le Tissier", "Mick Channon", "Terry Paine", "Francis Benali", "Claus Lundekvam", "Peter Shilton"],
  "Burnley Clarets": ["Jimmy McIlroy", "Jimmy Adamson", "Ray Pointer", "George Beel", "Martin Dobson", "Sam Vokes"],
  "Watford Hornets": ["Luther Blissett", "Tommy Mooney", "John Barnes", "Nigel Gibbs", "Troy Deeney", "Les Taylor"],
  "West Brom Baggies": ["Tony Brown", "Jeff Astle", "Ronnie Allen", "Cyrille Regis", "Bryan Robson", "Derek Kevan"],
  "Norwich Canaries": ["Kevin Drinkell", "Ken Brown", "Chris Sutton", "Darren Huckerby", "Grant Holt", "Bryan Gunn"],
  "Middlesbrough Boro": ["Wilf Mannion", "George Camsell", "Brian Clough", "Juninho", "Graeme Souness", "Mark Schwarzer"],
  "Millwall Lions": ["Barry Kitchener", "Neil Harris", "Teddy Sheringham", "Keith Weller", "Harry Cripps", "Tim Cahill"],
  "Bristol Robins": ["John Atyeo", "Gerry Gow", "Trevor Tainton", "Brian Clark", "Louis Carey", "Geoff Merrick"],
  "Blackburn Rovers": ["Alan Shearer", "Tim Sherwood", "Colin Hendry", "Tugay Kerimoğlu", "Bobby Langton", "Simon Garner"],
  "Stoke Potters": ["Stanley Matthews", "Gordon Banks", "John Ritchie", "Terry Conroy", "Mike Pejic", "Mark Stein"],
  "Swansea Swans": ["Ivor Allchurch", "Robbie James", "Leighton James", "Ashley Williams", "Alan Curtis"],
  "Derby Rams": ["Steve Bloomer", "Kevin Hector", "Roy McFarland", "Dave Mackay", "Archie Gemmill", "Peter Shilton"],
  "Preston Lilywhites": ["Tom Finney", "Bill Shankly", "Alex James", "Alan Kelly", "Tommy Thompson", "Willie Cunningham"],
  "QPR Hoops": ["Stan Bowles", "Rodney Marsh", "Gerry Francis", "Les Ferdinand", "Clive Allen", "Ian Dawes"],
  "Portsmouth Pompey": ["Jimmy Dickinson", "Peter Harris", "Alan Knight", "Linvoy Primus", "Kanu"],
  "Sheffield Owls": ["Andrew Wilson", "Ron Springett", "Chris Waddle", "Redfern Froggatt", "Mel Sterland", "John Sheridan"],
  "Oxford U's": ["Ron Atkinson", "Graham Atkinson", "John Aldridge", "Ray Houghton", "Joey Beauchamp", "Jim Magilton"],
  "Charlton Addicks": ["Sam Bartram", "Derek Hales", "Clive Mendonca", "Mark Kinsella", "Alan Curbishley", "Chris Powell"],
  "Wrexham Red Dragons": ["Mickey Thomas", "Dixie McNeil", "Joey Jones", "Bobby Shinton", "Arfon Griffiths"],
  "Bolton Trotters": ["Nat Lofthouse", "Jay-Jay Okocha", "Jussi Jääskeläinen", "Gary Speed", "Eiður Guðjohnsen", "John McGinlay"],
  "Royal Madrid CF": ["Alfredo Di Stéfano", "Raúl González", "Cristiano Ronaldo", "Iker Casillas", "Zinedine Zidane", "Sergio Ramos"],
  "Barça F.C.": ["Lionel Messi", "Johan Cruyff", "Xavi Hernández", "Andrés Iniesta", "Carles Puyol", "Ronaldinho"],
  "Atleti Colchoneros Madrid": ["Luis Aragonés", "Fernando Torres", "Diego Godín", "Paulo Futre", "Koke", "Diego Forlán"],
  "Basque Lions FC": ["Telmo Zarra", "José Ángel Iribar", "Aritz Aduriz", "Joseba Etxeberria", "Julen Guerrero", "Rafael Alkorta"],
  "La Real Txuri-Urdin": ["Luis Arconada", "Alberto Górriz", "Jesús Mari Satrústegui", "Xabi Prieto", "Jose Mari Bakero", "Roberto López Ufarte"],
  "F.C. Villa Submari": ["Marcos Senna", "Juan Román Riquelme", "Diego Forlán", "Bruno Soriano", "Robert Pirès", "Santi Cazorla"],
  "Los Beticos": ["Rafael Gordillo", "Joaquín", "Alfonso Pérez", "Julio Cardeñosa", "Rubén Castro", "Denílson"],
  "F.C Nervion": ["Jesús Navas", "Antonio Puerta", "Frédéric Kanouté", "Juan Arza", "Ivan Rakitić", "Luis Fabiano"],
  "València Murciélagos F.C.": ["Mario Kempes", "Gaizka Mendieta", "David Villa", "Santiago Cañizares", "Claudio López", "Roberto Ayala"],
  "Vigo Celestes F.C.": ["Iago Aspas", "Aleksandr Mostovoi", "Valeri Karpin", "Gustavo López", "Michel Salgado", "Claude Makélélé"],
  "Los Rojillos": ["Patxi Puñal", "Raúl García", "Nacho Monreal", "Javier Flaño", "Roberto Torres", "Pablo Orbaiz"],
  "Los Azulones": ["Cata Díaz", "Manu del Moral", "Roberto Soldado", "Juan Albín", "Pedro León", "Jaime Gavilán"],
  "Vallecas Rayito": ["Míchel", "Andoni Iraola", "Paco Jémez", "Laurie Cunningham", "David Cobeño", "Raúl de Tomás"],
  "Los Pericos": ["Raúl Tamudo", "Ricardo Zamora", "Sergio García", "Daniel Jarque", "Mauricio Pochettino", "Iván de la Peña"],
  "Los Albiazules": ["Jordi Cruyff", "Javi Moreno", "Iván Alonso", "Cosmin Contra", "Martín Astudillo", "Antonio Sivera"],
  "Levante Granotas FC": ["Johan Cruyff", "Keylor Navas", "Jefferson Lerma", "José Luis Morales", "Roger Martí"],
  "Elche Franjiverdes FC": ["Vicente Pahuet", "Pedro Bigas", "Fran Escribá", "Alfonso Fernández"],
  "Santander F.C.": ["Quique Setién", "Pedro Munitis", "Milucho", "Sergio Canales", "Íñigo Sainz-Maza"],
  "La Coruña 1906": ["Mauro Silva", "Fran", "Bebeto", "Roy Makaay", "Juan Carlos Valerón", "Djalminha"],
  "F.C. Malaga 1904": ["Isco", "Joaquín", "Roque Santa Cruz", "Weligton", "Júlio Baptista", "Santi Cazorla"],
  "Girona Blanquivermells FC": ["Cristhian Stuani", "Borja García", "Pere Pons", "Juanpe", "Migue"],
  "Mallorca Bermellones FC": ["Samuel Eto'o", "Miguel Ángel Nadal", "Dani Güiza", "Pierre Webó", "Aritz Aduriz"],
  "Las Palmas Amarillos FC": ["Pepín", "Juan Guedes", "Tonono", "Manolo Montes", "Jesé", "Kevin-Prince Boateng"],
  "Granada Nazaríes FC": ["César Rodríguez", "Guillermo Ochoa", "Myrto Uzuni", "Ramón Carranza", "Antonio Bombillar"],
  "Almería Indálicos FC": ["Álvaro Negredo", "Pablo Piatti", "Óscar Ustari", "Diego Alves"],
  "Cádiz Submarino FC": ["Mágico González", "Pepe Mejías", "Raúl López", "Chico Linares", "Pollito Roldán"],
  "Oviedo Carbayones FC": ["Isidro Lángara", "Herrerita", "Emilín", "Galé", "Marianín"],
  "Sporting Rojiblancos FC": ["Quini", "Abelardo", "David Villa", "Antonio Maceda", "Enzo Ferrero", "Cundi"],
  "Eibar Armeros FC": ["Dani García", "Borja Bastón", "Pedro León", "Kike García", "Gonzalo Escalante"],
  "Tenerife Blanquiazules FC": ["Fernando Redondo", "Juan Antonio Pizzi", "Felipe Miñambres", "Hugo Morales", "Jesús de Miguel"],
  "Los Pucelanos": ["Fernando Hierro", "Eusebio Sacristán", "Jorge da Silva", "Sergio Asenjo", "José Luis Saso"],
  "El Lega": ["Unai Bustinza", "Rubén Pérez", "Martín Mantovani", "Nabil El Zhar", "Gabriel Pires"],
  "Burgos Blanquinegros FC": ["Saúl Berjón", "Dani Pendín", "Antonio García Navajas", "Miguel Ángel Portugal"],
  "Albacete Queso Mecánico": ["Andrés Iniesta", "Fernando Morientes", "Keylor Navas", "Carlos Roa", "Marco Etcheverry", "Antonio Pacheco"],
  "Córdoba Califas FC": ["Juanín", "José Antonio Reyes", "Florin Andone", "Miguel Reina", "Paco Jémez"],
  "Castellón Albinegros FC": ["Gaizka Mendieta", "Pablo Hernández", "Leonardo Ulloa", "Ángel Dealbert"],
  "Pirineos Tricolors FC": ["Juanjo Camacho", "Andrés Fernández", "Álvaro Fernández", "Sandro Ramírez"],
  "Sabadell Arlequinados FC": ["Isidro Sánchez", "Ramón Montesinos", "Pepe Martínez", "Ramón Marañón", "Josep Palau"],
  "Celta Fortuna Celestes FC": ["Iago Aspas", "Aleksandr Mostovoi", "Valeri Karpin", "Gustavo López"],
  "Real Sociedad Sanse FC": ["Luis Arconada", "Alberto Górriz", "Jesús Mari Satrústegui", "Xabi Prieto"],
  "F.C. Bavyera Münih": ["Franz Beckenbauer", "Gerd Müller", "Lothar Matthäus", "Philipp Lahm", "Oliver Kahn", "Bastian Schweinsteiger"],
  "BVB Yellow Wall": ["Marco Reus", "Michael Zorc", "Matthias Sammer", "Jürgen Kohler", "Roman Weidenfeller", "Lars Ricken"],
  "RB Roten Bullen": ["Emil Forsberg", "Yussuf Poulsen", "Willi Orban", "Timo Werner", "Naby Keïta", "Péter Gulácsi"],
  "Bayer Werkself 04": ["Rudi Völler", "Michael Ballack", "Ulf Kirsten", "Bernd Schneider", "Zé Roberto", "Lúcio"],
  "VfB Schwaben 1893": ["Karl Allgöwer", "Guido Buchwald", "Hansi Müller", "Fredi Bobic", "Mario Gómez", "Cacau"],
  "Frankfurt Eagles": ["Jürgen Grabowski", "Bernd Hölzenbein", "Karl-Heinz Körbel", "Anthony Yeboah", "Jay-Jay Okocha", "Alexander Meier"],
  "SCF Black Forest Eagles": ["Nils Petersen", "Julian Schuster", "Christian Günter", "Joachim Löw", "Alain Sutter"],
  "TSG Hoffe 1899": ["Sejad Salihović", "Vedad Ibišević", "Roberto Firmino", "Andrej Kramarić", "Luiz Gustavo", "Demba Ba"],
  "Borussia Fohlen": ["Günter Netzer", "Berti Vogts", "Jupp Heynckes", "Allan Simonsen", "Lothar Matthäus", "Marco Reus"],
  "FSV Karevalsverein 05": ["Nikolče Noveski", "Mohamed Zidan", "Jürgen Klopp", "Shinji Okazaki", "Andreas Ivanschitz"],
  "SV Werderaner": ["Thomas Schaaf", "Claudio Pizarro", "Ailton", "Johan Micoud", "Torsten Frings", "Dieter Eilts", "Miroslav Klose"],
  "F.C. Fugger 1907": ["Daniel Baier", "Sascha Mölders", "Halil Altıntop", "Jan-Ingwer Callsen-Bracker", "Ja-Cheol Koo", "Alfred Finnbogason"],
  "Union Köpenick 1966": ["Torsten Mattuschka", "Christopher Trimmel", "Sebastian Polter", "Sören Brandy"],
  "F.C. Effzeh 48": ["Wolfgang Overath", "Toni Schumacher", "Pierre Littbarski", "Lukas Podolski", "Anthony Modeste", "Hannes Löhr"],
  "HSV Dino 1887": ["Uwe Seeler", "Kevin Keegan", "Felix Magath", "Manfred Kaltz", "Horst Hrubesch", "Rafael van der Vaart"],
  "Knappen 04 F.C.": ["Klaus Fichtel", "Stan Libuda", "Olaf Thon", "Ebbe Sand", "Gerald Asamoah", "Raúl", "Manuel Neuer"],
  "SC Ostwestfalen 07": ["Moritz Stoppelkamp", "Uwe Hünemeier", "Alban Meha", "Mario Vrančić"],
  "SV Kaiserlinde 07": ["Luca Schnellbacher", "Manuel Feil", "Nicolas Sessa", "Maurice Neubauer"],
  "Hertha Alte Dame FC": ["Pál Dárdai", "Michael Preetz", "Arne Friedrich", "Marcelinho", "Sebastian Deisler", "Marko Pantelić"],
  "Nürnberg Clubberer FC": ["Max Morlock", "Andreas Köpke", "Raphael Schäfer", "Marek Mintál", "Dieter Eckstein"],
  "Magdeburg Bördebauern FC": ["Jürgen Sparwasser", "Joachim Streich", "Martin Hoffmann", "Wolfgang Seguin", "Manfred Zapf"],
  "Wolfsburg Wölfe SC": ["Diego Benaglio", "Edin Džeko", "Grafite", "Marcel Schäfer", "Bas Dost", "Kevin De Bruyne"],
  "Kaiserslautern Roten Teufel FC": ["Fritz Walter", "Hans-Peter Briegel", "Andreas Brehme", "Stefan Kuntz", "Miroslav Klose", "Michael Ballack"],
  "Heidenheim Brenz FC": ["Marc Schnatterer", "Kevin Müller", "Norman Theuerkauf", "Denis Thomalla", "Tim Kleindienst"],
  "Hannover Roten FC": ["Robert Enke", "Steven Cherundolo", "Karim Haggui", "Didier Ya Konan", "Mohammed Abdellaoue", "Mike Hanke"],
  "Bielefeld Arminen FC": ["Fabian Klos", "Ewald Lienen", "Artur Wichniarek", "Patrick Owomoyela", "Ernst Kuster"],
  "Bochum Unabsteigbaren SC": ["Dariusz Wosz", "Thomas Zdebel", "Peter Peschel", "Stefan Kuntz", "Yıldıray Baştürk", "Paul Freier"],
  "St. Pauli Kiezkicker FC": ["Fabian Boll", "Marius Ebbers", "Holger Stanislawski", "Thomas Meggle", "Deniz Naki"],
  "Dresden Dynamo SC": ["Hans-Jürgen Kreische", "Dixie Dörner", "Matthias Sammer", "Ulf Kirsten", "Jörg Stübner", "Andreas Trautmann"],
  "Braunschweig Löwen SC": ["Lothar Ulsaß", "Franz Merkhoffer", "Wolfgang Frank", "Ronald Worm", "Jürgen Moll", "Bernd Gersdorff"],
  "Osnabrück Lila-Weißen SC": ["Joe Enochs", "Daniel Thioune", "Uwe Brunn", "Andreas Wagner", "Claus-Dieter Wollitz"],
  "Greuther Fürth Kleeblätter FC": ["Karl Mai", "Herbert Erhardt", "Julius Hirsch", "Heiko Westermann", "Roberto Hilbert"],
  "Darmstadt Lilien SC": ["Aytaç Sulu", "Tobias Kempe", "Marcel Schuhen", "Marcel Heller", "Dominik Stroh-Engel"],
  "Karlsruhe Blau-Weiße SC": ["Oliver Kahn", "Mehmet Scholl", "Thomas Häßler", "Edgar Schmitt", "Sean Dundee"],
  "Holstein Störche SC": ["Andreas Köpke", "Gerd Koll", "Henry Peper", "Hans-Peter Ehlers", "Ernst Möller"],
  "Cottbus Lausitzer FC": ["Vasile Miriuță", "Sebastian Helbig", "Marko Topić", "Ervin Skela"],
  "Lombardia Milano": ["Javier Zanetti", "Giuseppe Meazza", "Giacinto Facchetti", "Diego Milito", "Sandro Mazzola", "Esteban Cambiasso"],
  "Milano F.C.": ["Paolo Maldini", "Franco Baresi", "Marco van Basten", "Kaká", "Andriy Shevchenko", "Andrea Pirlo"],
  "Piemonte Calcio": ["Alessandro Del Piero", "Gianluigi Buffon", "Michel Platini", "Pavel Nedvěd", "Gaetano Scirea", "Giorgio Chiellini"],
  "SSC Blue Napoli": ["Diego Maradona", "Marek Hamšík", "Dries Mertens", "Ciro Ferrara", "Lorenzo Insigne", "Careca"],
  "1927 Roma F.C.": ["Francesco Totti", "Daniele De Rossi", "Bruno Conti", "Falcão", "Gabriel Batistuta"],
  "Bergamo Calcio F.C.": ["Papu Gómez", "Gianpaolo Bellini", "Glenn Strömberg", "Filippo Inzaghi", "Domenico Morfeo"],
  "Latium F.C.": ["Giorgio Chinaglia", "Pino Wilson", "Alessandro Nesta", "Pavel Nedvěd", "Beppe Signori", "Miroslav Klose"],
  "Firenze Calcio": ["Gabriel Batistuta", "Giancarlo Antognoni", "Rui Costa", "Francesco Toldo", "Roberto Baggio", "Manuel Pasqual"],
  "Bologna Rossoblu 09": ["Giacomo Bulgarelli", "Angelo Schiavio", "Giuseppe Signori", "Roberto Baggio", "Marino Perani", "Marco Di Vaio"],
  "Torino Granata": ["Valentino Mazzola", "Paolo Pulici", "Francesco Graziani", "Giorgio Ferrini", "Gigi Meroni", "Andrea Belotti"],
  "Genova F.C.": ["Gianluca Signorini", "Roberto Pruzzo", "Renzo De Vecchi", "Diego Milito", "Felice Levratto"],
  "Udine F.C.": ["Antonio Di Natale", "Zico", "Oliver Bierhoff", "Alexis Sánchez", "Fabio Quagliarella"],
  "Sassuolo F.C.": ["Domenico Berardi", "Francesco Magnanelli", "Antonino Ragusa", "Nicola Sansone", "Matteo Politano"],
  "Lario Como F.C.": ["Stefano Borgonovo", "Marco Tardelli", "Dan Corneliusson", "Pasquale Bruno", "Adriano Lombardi"],
  "Frosinone Giallazzurri": ["Daniel Ciofani", "Francesco Zampano", "Camillo Ciano", "Federico Dionisi"],
  "Cagliari 1920": ["Gigi Riva", "Enrico Albertosi", "Daniele Conti", "Nenê", "Enzo Francescoli", "João Pedro"],
  "Brianzoli Monza 1912": ["Pierluigi Casiraghi", "Alessandro Costacurta", "Francesco Antonioli", "Daniele Massaro", "Evaristo Beccalossi"],
  "Salento Lecce 1908": ["Javier Chevantón", "Michele Lo Russo", "Antonio Conte", "Pedro Pasculli", "Graziano Pellè"],
  "Venezia Laguna F.C.": ["Filippo Maniero", "Álvaro Recoba", "Francesco Pernigo", "Roberto Bellinazzi"],
  "Ducale Parma 1913": ["Gianfranco Zola", "Faustino Asprilla", "Gianluigi Buffon", "Hernán Crespo", "Fabio Cannavaro", "Lilian Thuram"],
  "Palermo Rosanero FC": ["Fabrizio Miccoli", "Luca Toni", "Javier Pastore", "Andrea Barzagli", "Eugenio Corini", "Edinson Cavani"],
  "Modena Canarini SC": ["Renato Brighenti", "Marco Ballotta", "Attilio Fresia", "Sauro Frutti"],
  "Ascoli Picchio FC": ["Giuseppe Iachini", "Giuseppe Carillo", "Antonio Aloisi", "Domenico Agostini", "Adelio Moro"],
  "Cesena Cavallucci FC": ["Walter Schachner", "Marco Parolo", "Emiliano Bonazzoli", "Marco Giampaolo"],
  "Avellino Lupi FC": ["Dirceu", "Juary", "Adriano Lombardi", "Franco Colomba", "Paolo Benedetti"],
  "Benevento Stregoni SC": ["Alberto Brignoli", "Fabio Lucioni", "Gaetano Letizia", "Amato Ciciretti", "Riccardo Improta"],
  "Pisa Nerazzurri FC": ["Diego Simeone", "Dunga", "Klaus Berggreen", "Michele Padovano", "Alessio Cerci"],
  "Mantova Virgiliani FC": ["Dino Zoff", "Angelo Sormani", "Karl-Heinz Schnellinger", "Anton Allemann"],
  "Südtirol Biancorossi FC": ["Manuel Fischnaller", "Alessandro Iacobucci", "Daniele Casiraghi", "Matteo Rover"],
  "Verona Gialloblù SC": ["Preben Elkjær", "Hans-Peter Briegel", "Roberto Tricella", "Luca Toni", "Rafael", "Pierino Fanna"],
  "Padova Biancoscudati FC": ["Kurt Hamrin", "Sergio Brighenti", "Aurelio Milani", "Alessandro Del Piero"],
  "Cremonese Grigiorossi FC": ["Gianluca Vialli", "Antonio Cabrini", "Attilio Lombardo", "Riccardo Maspero", "Aristide Guarneri"],
  "Juve Stabia Vespe FC": ["Romeo Menti", "Marco Sau", "Leonardo Candellone", "Adorante"],
  "Sampdoria Blucerchiati FC": ["Roberto Mancini", "Gianluca Vialli", "Moreno Mannini", "Pietro Vierchowod", "Francesco Flachi", "Fabio Quagliarella"],
  "Catanzaro Aquile FC": ["Massimo Palanca", "Claudio Ranieri", "Massimo Mauro", "Gianni Improta", "Adriano Banelli"],
  "Arezzo Amaranto FC": ["Francesco Graziani", "Fabio Bazzani", "Mario Frick", "Davide Moscardelli", "Abel Balbo"],
  "Vicenza Biancorossi FC": ["Paolo Rossi", "Roberto Baggio", "Luis Vinício", "Luigi Menti", "Piero Spinato"],
  "Empoli Azzurri FC": ["Antonio Di Natale", "Luca Toni", "Sebastian Giovinco", "Massimo Maccarone", "Claudio Marchisio", "Piotr Zieliński"],
  "Paris Rouge Bleu": ["Zlatan Ibrahimović", "Pauleta", "Raí", "Safet Sušić", "Thiago Silva", "Marco Verratti"],
  "Marseille Phoceens FC": ["Jean-Pierre Papin", "Chris Waddle", "Didier Drogba", "Steve Mandanda", "Basile Boli"],
  "Lyon Gones F.C.": ["Juninho Pernambucano", "Grégory Coupet", "Sidney Govou", "Karim Benzema", "Alexandre Lacazette", "Florent Malouda"],
  "Monaco Rouge et Blanc": ["Jean-Luc Ettori", "Thierry Henry", "Glenn Hoddle", "Emmanuel Petit", "Radamel Falcao", "Youri Djorkaeff"],
  "Lille Nord Dogues": ["Eden Hazard", "Yohan Cabaye", "Mathieu Debuchy", "Rio Mavuba", "Salomon Kalou", "Gervinho"],
  "Lens Sang et Or": ["Stefan Dembicki", "Ahmed Oudjani", "Georges Lech", "Maryan Wisnieski", "Marc-Vivien Foé", "Daniel Leclercq"],
  "Nice aiglons F.C.": ["Marcel Domingo", "Antoine Bonifaci", "Victor Nurenberg", "Joaquín Valle", "Hatem Ben Arfa"],
  "Rennes 1901": ["Sylvain Wiltord", "Yoann Gourcuff", "Jimmy Briand", "Yacine Brahimi", "Ousmane Dembélé", "Eduardo Camavinga"],
  "Strasbourg alsace": ["René Hauss", "Oskar Rohr", "Frank Leboeuf", "Oscar Heisserer", "José Luis Chilavert", "Aleksandr Mostovoi"],
  "Garonne Toulouse F.C.": ["Fabien Barthez", "André-Pierre Gignac", "Wissam Ben Yedder", "Martin Braithwaite", "Daniel Jeandupeux"],
  "Brest Armorique F.C.": ["David Ginola", "Franck Ribéry", "Stéphane Guivarc'h", "Roberto Cabañas", "Corentin Martins"],
  "La havre Normandie 72": ["Lassana Diarra", "Riyad Mahrez", "Jean-Alain Boumsong", "Benjamin Mendy", "Steve Mandanda", "Ibrahim Ba"],
  "Lorient Merlus F.C.": ["Laurent Koscielny", "André-Pierre Gignac", "Seydou Keita", "Bakari Koné", "Ulrich Le Pen"],
  "Bourgogne Auxerre 1905": ["Eric Cantona", "Laurent Blanc", "Stéphane Guivarc'h", "Philippe Mexès", "Basile Boli", "Djibril Cissé"],
  "Angers anjou": ["Raymond Kopa", "Steve Savidan", "Karl Toko Ekambi", "Jean-Marc Guillou", "Claudiu Keserü"],
  "Paris Sud Bleu F.C.": ["Kevin Trapp", "Emmanuel Mbemba", "Jonathan Ikoné", "Moses Simon"],
  "Champagne Troyes F.C.": ["Jérôme Rothen", "Bafétimbi Gomis", "Gérard Tonnel", "Ilija Petković", "Slađan Đukić"],
  "Le mans Sarthe": ["Didier Drogba", "Gervinho", "Grafite", "Romaric", "Stéphane Sessègnon"],
  "Saint-Étienne Verts FC": ["Dominique Rocheteau", "Michel Platini", "Jean-Michel Larqué", "Hervé Revelli", "Johnny Rep", "Osvaldo Piazza"],
  "Nancy Chardons FC": ["Michel Platini", "Pablo Correa", "Tony Cascarino", "Mustapha Hadji", "Youssouf Hadji"],
  "Montpellier Paillade SC": ["Laurent Blanc", "Carlos Valderrama", "Olivier Giroud", "Eric Cantona", "Younès Belhanda"],
  "Reims Champenois FC": ["Raymond Kopa", "Just Fontaine", "Robert Jonquet", "Roger Piantoni", "Michel Hidalgo"],
  "Metz Grenats FC": ["Robert Pirès", "Louis Saha", "Sylvain Kastendeuch", "Miralem Pjanić"],
  "Pau Béarnais FC": ["André-Pierre Gignac", "Édouard Cissé", "Nguyễn Quang Hải", "Paul Escudé"],
  "Red Star Audoniens FC": ["Helenio Herrera", "Paul Nicolas", "David Bellion", "Steve Marlet", "Guillermo Stábile", "Nestor Combin"],
  "Dijon Ducs FC": ["Pierre-Emerick Aubameyang", "Gaël Kakuta", "Eric Carrière", "Stéphane Mangione", "Júlio Tavares"],
  "Dunkerque Maritimes FC": ["Jocelyn Blanchard", "Lucien Gianelloni", "Louis Dron", "Gaëtan Courtet", "Leverton Pierre"],
  "Nantes Canaris FC": ["Mickaël Landreau", "Patrice Loko", "Marcel Desailly", "Christian Karembeu", "Claude Makélélé", "Japhet N'Doram"],
  "Guingamp Armor FC": ["Didier Drogba", "Florent Malouda", "Fabrice Abriel", "Vincent Candela", "Laurent Koscielny", "Anthony Knockaert"],
  "Boulogne Côte d'Opale FC": ["Grégory Thil"],
  "Laval Tango FC": ["Pierre-Emerick Aubameyang", "Frank Leboeuf", "Djimi Traoré", "Francis Coquelin", "Serhou Guirassy", "Yoane Wissa"],
  "Clermont Auvergnats FC": ["Mohamed Bayo", "Jodel Dossou", "Johan Gastien", "Clément Pinault"],
  "Sochaux Lionceaux FC": ["Roger Courtois", "Albert Rust", "Yannick Stopyra", "Bernard Genghini", "Jérémy Ménez", "Ivan Perišić"],
  "Porto Dragões F.C.": ["Vítor Baía", "Deco", "Jorge Costa", "Paulo Futre", "Hulk", "Ricardo Quaresma"],
  "Lisboa Águias 1904": ["Eusébio", "Rui Costa", "Luisão", "Nuno Gomes", "Mário Coluna", "Jonas"],
  "Lisboa Leões 1906": ["Luís Figo", "Fernando Peyroteo", "Manuel Fernandes", "Cristiano Ronaldo", "Liedson"],
  "Açores Bravos F.C.": ["José Vidigal", "Kali", "Mauro", "Francisco Zuela"],
  "Arouca Lobos": ["David Simão", "André Bukia", "Nuno Coelho", "Tiago Esgaio", "João Basso"],
  "Barcelos Galos F.C.": ["Paulo Jorge", "Tuck", "Jorge Casquilha", "Rúben Fernandes", "Fran Navarro"],
  "Braga 1921": ["Alan", "Ricardo Horta", "Custódio", "Hélder Barbosa"],
  "Madeira Alvinegros": ["Pepe", "Danny", "Edmilson", "Éder"],
  "Madeira leoes": ["Cristiano Ronaldo", "Nenê", "Serginho", "Adriano"],
  "Casapianos 1920": ["Cândido de Oliveira", "Afonso Alvito", "José Fonte", "Kélian Nsona"],
  "Vila do Conde Rio": ["Paulinho Santos", "Quim", "Rui Jorge", "Fábio Coentrão", "Jan Oblak"],
  "Cascais Estoril F.C.": ["Licá", "Vagner", "João Coimbra", "Steven Vitória", "Joel Robles"],
  "Eindhoven Boeren": ["Romário", "Ruud van Nistelrooy", "Phillip Cocu", "Willy van der Kuijlen", "Arjen Robben"],
  "Amsterdam Goden": ["Johan Cruyff", "Marco van Basten", "Frank Rijkaard", "Jari Litmanen", "Dennis Bergkamp", "Clarence Seedorf"],
  "Rotterdam Noord Kameraden": ["Coen Moulijn", "Willem van Hanegem", "Wim Jansen", "Pierre van Hooijdonk", "Giovanni van Bronckhorst", "Dirk Kuyt"],
  "Utrecht Domsted": ["Dirk Kuyt", "Jan Wouters", "Dries Mertens", "Ricky van Wolfswinkel"],
  "Alkmaar Kaas F.C.": ["Kees Kist", "Sergio Romero", "Mounir El Hamdaoui", "Shota Arveladze"],
  "Twente Tukker F.C.": ["Theo Janssen", "Bryan Ruiz", "Luuk de Jong", "Blaise Nkufo", "Nacer Chadli", "Marc Janko"],
  "Heerenveen Frisia": ["Jon Dahl Tomasson", "Dennis Rommedahl", "Afonso Alves", "Bas Dost"],
  "Groningen Noorden F.C.": ["Arjen Robben", "Luis Suárez", "Erik Nevland", "Marc Hoogveld"],
  "Brugge Blauw 1891": ["Raoul Lambert", "Jan Ceulemans", "Franky Van der Elst", "Gert Verheyen"],
  "Anderlecht Paars-Wit": ["Paul Van Himst", "Rob Rensenbrink", "Enzo Scifo", "Franky Vercauteren", "Pär Zetterberg", "Vincent Kompany"],
  "Genk Limburg Blauw": ["Kevin De Bruyne", "Thibaut Courtois", "Kalidou Koulibaly", "Leandro Trossard", "Jelle Vossen"],
  "Liège Rouches": ["Wilfried Van Moer", "Eric Gerets", "Michel Preud'homme", "Milan Jovanović", "Steven Defour", "Axel Witsel"],
  "Mechelen Kakkers": ["Michel Preud'homme", "Eli Ohana", "John Bosman", "Piet den Boer"],
  "Beveren Leeuwen": ["Jean-Marie Pfaff"],
  "Celtic Bhoys FC": ["Henrik Larsson", "Jimmy Johnstone", "Billy McNeill", "Callum McGregor", "Scott Brown"],
  "Rangers Gers FC": ["Ally McCoist", "Brian Laudrup", "Richard Gough", "James Tavernier", "Jermain Defoe"],
  "Hearts Jambos FC": ["John Robertson", "Gary Mackay", "Craig Gordon", "Steven Pressley", "Alfie Conn", "Tommy Walker"],
  "Aberdeen Dons FC": ["Willie Miller", "Alex McLeish", "Jim Leighton", "Mark McGhee", "Eric Black", "Gordon Strachan"],
  "Hibernian Hibees FC": ["Gordon Smith", "Pat Stanton", "Lawrie Reilly", "Eddie Turnbull", "Franck Sauzée", "Russell Latapy"],
  "Dundee United Terrors FC": ["Paul Sturrock", "Maurice Malpas", "Hamish McAlpine", "Paul Hegarty", "Ralph Milne"],
  "Motherwell Well FC": ["Phil O'Donnell", "Willie Pettigrew", "Stevie Hammell", "Stephen Craigan", "Keith Lasley"],
  "Kilmarnock Killie FC": ["Kris Boyd", "Ray Montgomerie", "Mixu Paatelainen"],
  "St. Mirren Buddies FC": ["Paul Lambert", "Tony Fitzpatrick", "Frank McAvennie", "Billy Thomson"],
  "Dundee Dark Blues FC": ["Alan Gilzean", "Ian Ure", "Charlie Cooke", "Claudio Caniggia", "Georgi Nemsadze"],
  "St. Johnstone Saints FC": ["Roddy Grant", "Steven MacLean", "Jason Scotland", "Callum Davidson", "Alan Main"],
  "Falkirk Bairns FC": ["John Hughes", "Russell Latapy", "Alex Parker"],
  "Bern Young Boys SC": ["Hakan Yakin", "Marco Wölfli", "Seydou Doumbia", "Guillaume Hoarau", "Raphael Nuzzolo"],
  "Basel Rhine FC": ["Karl Odermatt", "Alexander Frei", "Marco Streller", "Ivan Rakitić", "Xherdan Shaqiri", "Granit Xhaka"],
  "Zagreb Modri FC": ["Zvonimir Boban", "Davor Šuker", "Luka Modrić", "Eduardo da Silva", "Dario Šimić"],
  "Split Bili FC": ["Slaven Bilić", "Alen Bokšić", "Igor Štimac", "Ivica Šurjak", "Zlatko Vujović", "Zoran Vulić"],
  "Trondheim Trolls FC": ["Harald Brattbakk", "Sigurd Rushfeldt", "Roar Strand", "Bent Skammelsrud"],
  "Molde Blue Waves": ["Ole Gunnar Solskjær", "Magne Hoseth", "Daniel Berg Hestad", "Erling Haaland"],
  "Bergen Red Lions": ["Thorstein Helstad", "Erik Huseklepp", "Azar Karadaş", "Kristofer Hæstad"],
  "Brøndby Yellow-Blues": ["Peter Schmeichel", "Michael Laudrup", "Brian Laudrup", "Kim Vilfort", "Morten Wieghorst", "Ebbe Sand"],
  "Copenhagen Lions FC": ["Jesper Grønkjær", "César Santín", "Thomas Delaney"],
  "Midtjylland Wolves FC": ["Pione Sisto", "Erik Sviatchenko", "Awer Mabil", "Tim Sparv", "Paul Onuachu"],
  "Nordsjælland Tigers FC": ["Mikkel Damsgaard", "Andreas Skov Olsen"],
  "Salzburg Alps FC": ["Marc Janko", "Sadio Mané", "Erling Haaland", "Christoph Leitgeb", "Alexander Walke", "Andreas Ulmer"],
  "Graz Blackies SC": ["Mario Haas", "Ivica Vastić", "Hannes Reinmayr"],
  "Vienna Rapidia SC": ["Hans Krankl", "Steffen Hofmann", "Didi Kühbauer", "Peter Schöttel", "Zoran Barišić"],
  "Vienna Austriana FC": ["Herbert Prohaska", "Toni Polster", "Ernst Ocwirk", "Robert Sara"],
  "Malmö Diadem FC": ["Zlatan Ibrahimović", "Markus Rosenberg", "Daniel Andersson"],
  "Gothenburg Angels FC": ["Glenn Hysén", "Thomas Ravelli", "Torbjörn Nilsson", "Håkan Mild", "Stefan Pettersson"],
  "St. Petersburg Zenitians": ["Andrei Arshavin", "Aleksandr Kerzhakov", "Vyacheslav Malafeev", "Anatoliy Tymoshchuk", "Aleksandr Anyukov", "Hulk"],
  "Moskva Dynamo Icons": ["Lev Yashin", "Konstantin Beskov", "Igor Chislenko", "Aleksandr Kokorin"],
  "Moskva Myaso SC": ["Igor Netto", "Nikita Simonyan", "Fyodor Cherenkov", "Yegor Titov", "Dmitri Alenichev"],
  "Moskva Konniki SC": ["Igor Akinfeev", "Vágner Love", "Alan Dzagoev", "Vasili Berezutski", "Sergei Ignashevich", "Seydou Doumbia"],
  "Krasnodar Bulls FC": ["Fyodor Smolov", "Pavel Mamaev", "Wanderson", "Yuri Gazinsky"],
  "Kazan Ruby Stones": ["Gökdeniz Karadeniz", "Sergei Semak", "Roman Sharonov", "Aleksandr Bukharov"],
  "Moskva Parovozy SC": ["Dmitri Loskov", "Dmitri Sychev", "Aleksandr Samedov", "Maniche"],
  "Makhachkala Caspian FC": ["Samuel Eto'o", "Roberto Carlos", "Yuri Zhirkov", "Willian", "Mbark Boussoufa"],
  "Donetsk Miners FC": ["Darijo Srna", "Fernandinho", "Willian", "Luiz Adriano", "Henrikh Mkhitaryan"],
  "Kyiv Dynamo FC": ["Oleg Blokhin", "Andriy Shevchenko", "Igor Belanov", "Serhiy Rebrov", "Oleksandr Shovkovskiy"],
  "Poznań Railwaymen SC": ["Robert Lewandowski", "Piotr Reiss", "Artjoms Rudņevs", "Bartosz Bosacki"],
  "Zabrze Coalminers SC": ["Włodzimierz Lubański", "Ernest Pohl", "Jerzy Gorgoń", "Stanisław Oślizło", "Hubert Kostka"],
  "Warsaw Legionaries FC": ["Kazimierz Deyna", "Lucjan Brychczy", "Jacek Zieliński", "Miroslav Radović", "Artur Boruc"],
  "Kraków White Stars FC": ["Henryk Reyman", "Kazimierz Kmiecik", "Maciej Żurawski", "Tomasz Frankowski", "Radosław Sobolewski"],
  "Łódź Widzewiacy FC": ["Zbigniew Boniek", "Włodzimierz Smolarek", "Józef Młynarczyk", "Marek Dziuba", "Tomasz Łapiński"],
  "Panathinaikos Trifilli FC": ["Mimis Domazos", "Antonis Antoniadis", "Kostas Nikolaidis", "Dimitris Saravakos", "Giorgos Karagounis", "Angelos Basinas"],
  "Olympiacos Thrylos FC": ["Giorgos Sideris", "Giorgos Delikaris", "Predrag Đorđević", "Rivaldo", "Kostas Mitroglou"],
  "AEK Enosi FC": ["Mimis Papaioannou", "Stelios Manolas", "Vasilis Tsiartas", "Demis Nikolaidis", "Kostas Nestoridis", "Theodoros Zagorakis"],
  "PAOK Dikefalos FC": ["Giorgos Koudas", "Dimitris Paridis", "Zisis Vryzas", "Dimitris Salpingidis"],
  "Red Star Delije FC": ["Dragan Džajić", "Dejan Savićević", "Siniša Mihajlović", "Darko Pančev", "Vladimir Jugović", "Dejan Stanković"],
  "Partizan Grobari FC": ["Stjepan Bobek", "Milan Galić", "Savo Milošević", "Predrag Mijatović", "Saša Ilić", "Zvonimir Vukić"],
  "Slavia Sešívaní": ["Josef Bican", "Antonín Puč", "Karel Poborský", "Vladimír Šmicer", "Tomáš Souček"],
  "Sparta Rudí": ["Tomáš Rosický", "Pavel Nedvěd", "Horst Siegl", "Tomáš Řepka"],
  "Viktoria Plzeňáci": ["Pavel Horváth", "David Limberský", "Daniel Kolář", "Marek Bakoš"],
  "Baník Chachar": ["Milan Baroš", "Tomáš Galásek", "Rostislav Vojáček", "Marek Jankulovski"],
  "FCSB Roș-Albaștri FC": ["Helmuth Duckadam", "Marius Lăcătuș", "Gheorghe Hagi", "Miodrag Belodedici", "Anghel Iordănescu"],
  "Dinamo Câinii FC": ["Cornel Dinu", "Dudu Georgescu", "Ionel Dănciulescu", "Florin Răducioiu"],
  "Universitatea Știința FC": ["Ilie Balaci", "Rodion Cămătaru", "Costică Ștefănescu", "Silviu Lung"],
  "CFR Feroviarii SC": ["Mario Camora", "Cadú", "Emmanuel Culio", "Ciprian Deac"],
  "Bursa 1963 SC": ["Pablo Batalla", "Volkan Şen", "Sercan Yıldırım", "İbrahim Öztürk", "Ozan İpek"],
};

const COUNTRY_FALLBACK_LEGENDS: Record<string, string[]> = {
  "Türkiye": ["Hakan Şükür", "Rüştü Reçber", "Bülent Korkmaz", "Tugay Kerimoğlu", "Emre Belözoğlu", "Nihat Kahveci", "Arda Turan", "Metin Oktay", "Lefter Küçükandonyadis", "Tanju Çolak", "Sergen Yalçın"],
  "İngiltere": ["Alan Shearer", "Gary Lineker", "Paul Gascoigne", "Michael Owen", "Rio Ferdinand", "David Beckham", "Bobby Moore", "Gordon Banks"],
  "İspanya": ["Fernando Hierro", "David Silva", "Xabi Alonso", "Emilio Butragueño", "Cesc Fàbregas", "David Villa", "Raúl González", "Carles Puyol"],
  "Almanya": ["Bastian Schweinsteiger", "Miroslav Klose", "Michael Ballack", "Rudi Völler", "Jürgen Klinsmann", "Toni Kroos", "Franz Beckenbauer", "Lothar Matthäus"],
  "İtalya": ["Roberto Baggio", "Andrea Pirlo", "Fabio Cannavaro", "Alessandro Nesta", "Filippo Inzaghi", "Christian Vieri", "Dino Zoff", "Paolo Rossi"],
  "Fransa": ["Zinedine Zidane", "Patrick Vieira", "Robert Pirès", "Laurent Blanc", "Claude Makélélé", "Michel Platini", "Just Fontaine", "Raymond Kopa"],
  "Portekiz": ["Luís Figo", "Rui Costa", "Deco", "Ricardo Carvalho", "Simão Sabrosa", "Pepe", "Eusébio", "Paulo Futre"],
  "Hollanda": ["Clarence Seedorf", "Wesley Sneijder", "Ruud Gullit", "Jaap Stam", "Edwin van der Sar", "Robin van Persie", "Johan Neeskens", "Dennis Bergkamp"],
  "Belçika": ["Enzo Scifo", "Jan Ceulemans", "Jean-Marie Pfaff", "Marc Wilmots", "Paul Van Himst", "Vincent Kompany", "Eden Hazard", "Michel Preud'homme"],
  "İskoçya": ["Kenny Dalglish", "Graeme Souness", "Denis Law", "Gordon Strachan", "Darren Fletcher", "Billy Bremner", "Jim Baxter", "Ally McCoist"],
  "İsviçre": ["Alexander Frei", "Stéphane Chapuisat", "Ciriaco Sforza", "Alain Geiger", "Marco Streller", "Hakan Yakin", "Stephan Lichtsteiner", "Köbi Kuhn"],
  "Hırvatistan": ["Davor Šuker", "Zvonimir Boban", "Luka Modrić", "Ivan Rakitić", "Robert Prosinečki", "Slaven Bilić", "Dario Srna", "Mario Mandžukić"],
  "Norveç": ["Ole Gunnar Solskjær", "Tore André Flo", "John Arne Riise", "Erling Haaland", "Martin Ødegaard", "Jan Åge Fjørtoft", "Henning Berg", "Jostein Flo"],
  "Danimarka": ["Peter Schmeichel", "Michael Laudrup", "Brian Laudrup", "Morten Olsen", "Allan Simonsen", "Jon Dahl Tomasson", "Christian Eriksen", "Kasper Schmeichel"],
  "Avusturya": ["David Alaba", "Toni Polster", "Hans Krankl", "Herbert Prohaska", "Marko Arnautović", "Andreas Herzog", "Ivica Vastić", "Ernst Happel"],
  "İsveç": ["Zlatan Ibrahimović", "Henrik Larsson", "Thomas Ravelli", "Fredrik Ljungberg", "Glenn Hysén", "Kennet Andersson", "Olof Mellberg", "Tomas Brolin"],
  "Rusya": ["Lev Yashin", "Igor Netto", "Valery Karpin", "Andrei Arshavin", "Igor Akinfeev", "Yuri Zhirkov", "Roman Pavlyuchenko", "Aleksandr Mostovoi"],
  "Ukrayna": ["Oleg Blokhin", "Andriy Shevchenko", "Igor Belanov", "Serhiy Rebrov", "Oleksandr Shovkovskiy", "Anatoliy Tymoshchuk", "Andriy Yarmolenko", "Darijo Srna"],
  "Polonya": ["Robert Lewandowski", "Zbigniew Boniek", "Kazimierz Deyna", "Włodzimierz Lubański", "Grzegorz Lato", "Jerzy Dudek", "Jakub Błaszczykowski", "Włodzimierz Smolarek"],
  "Yunanistan": ["Theodoros Zagorakis", "Giorgos Karagounis", "Mimis Papaioannou", "Mimis Domazos", "Vasilis Tsiartas", "Angelos Charisteas", "Kostas Nikolaidis", "Antonis Nikopolidis"],
  "Sırbistan": ["Dragan Džajić", "Dejan Savićević", "Siniša Mihajlović", "Dejan Stanković", "Nemanja Vidić", "Savo Milošević", "Predrag Mijatović", "Vladimir Jugović"],
  "Çekya": ["Pavel Nedvěd", "Tomáš Rosický", "Petr Čech", "Karel Poborský", "Jan Koller", "Milan Baroš", "Josef Masopust", "Antonín Panenka"],
  "Romanya": ["Gheorghe Hagi", "Gheorghe Popescu", "Dan Petrescu", "Adrian Mutu", "Marius Lăcătuș", "Helmuth Duckadam", "Florin Răducioiu", "Cristian Chivu"],
};

function pickClubLegends(teamName: string, country: string, seedNum: number): [string, string] {
  const fb = COUNTRY_FALLBACK_LEGENDS[country] || COUNTRY_FALLBACK_LEGENDS['İngiltere'];
  const own = CLUB_LEGENDS[teamName];
  const pool = own ? (own.length >= 4 ? own : [...own, ...fb.filter((x) => !own.includes(x))].slice(0, Math.max(4, own.length))) : fb;
  const idx1 = Math.abs(seedNum + hashStr(teamName) + rnd(0, pool.length - 1)) % pool.length;
  const idx2 = (idx1 + 1 + rnd(0, Math.max(0, pool.length - 2))) % pool.length;
  return [pool[idx1], pool[idx2 === idx1 ? (idx1 + 1) % pool.length : idx2]];
}

const DERBY_PAIRS: [string, string][] = [
  ['Galata 1905 F.C.', 'Fener 1907 F.C.'], ['Galata 1905 F.C.', 'Beşiktaş 1903 F.C.'], ['Fener 1907 F.C.', 'Beşiktaş 1903 F.C.'],
  ['Trabzon 1967', 'Fener 1907 F.C.'], ['Trabzon 1967', 'Galata 1905 F.C.'], ['Trabzon 1967', 'Beşiktaş 1903 F.C.'],
  ['Dadaşlar 1968 F.C.', ERZURUM_GENCLER_TEAM],
  ['Celtic Bhoys FC', 'Rangers Gers FC'],
  ['Blue Manchester', 'Red Devils FC'], ['North London Gunners', 'North London Spurs'], ['Merseyside Reds', 'Merseyside Blues'],
  ['Merseyside Reds', 'Red Devils FC'], ['North London Gunners', 'West London Blues'], ['Royal Madrid CF', 'Barça F.C.'],
  ['Royal Madrid CF', 'Atleti Colchoneros Madrid'], ['Los Beticos', 'F.C Nervion'], ['Basque Lions FC', 'La Real Txuri-Urdin'],
  ['F.C. Bavyera Münih', 'BVB Yellow Wall'], ['F.C. Bavyera Münih', 'Bayer Werkself 04'], ['HSV Dino 1887', 'SV Werderaner'],
  ['Lombardia Milano', 'Milano F.C.'], ['Lombardia Milano', 'Piemonte Calcio'], ['1927 Roma F.C.', 'Latium F.C.'],
  ['Piemonte Calcio', 'Torino Granata'], ['Piemonte Calcio', 'SSC Blue Napoli'], ['Paris Rouge Bleu', 'Marseille Phoceens FC'],
  ['Lyon Gones F.C.', 'Marseille Phoceens FC'], ['Lille Nord Dogues', 'Lens Sang et Or'], ['Porto Dragões F.C.', 'Lisboa Águias 1904'],
  ['Lisboa Águias 1904', 'Lisboa Leões 1906'], ['Porto Dragões F.C.', 'Lisboa Leões 1906'], ['Amsterdam Goden', 'Rotterdam Noord Kameraden'],
  ['Amsterdam Goden', 'Eindhoven Boeren'], ['Brugge Blauw 1891', 'Anderlecht Paars-Wit'], ['Olympiacos Thrylos FC', 'Panathinaikos Trifilli FC'],
  ['AEK Enosi FC', 'PAOK Dikefalos FC'], ['Red Star Delije FC', 'Partizan Grobari FC'], ['Slavia Sešívaní', 'Sparta Rudí'],
  ['Zagreb Modri FC', 'Split Bili FC'], ['Copenhagen Lions FC', 'Brøndby Yellow-Blues'], ['Donetsk Miners FC', 'Kyiv Dynamo FC'],
];

function isDerbyMatch(a: string, b: string): boolean {
  return DERBY_PAIRS.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
}

function detectCriticalReason(ctx: {
  kind: 'league' | 'euro' | 'cup';
  stage?: string;
  round?: number;
  myTeamName: string;
  oppTeamName: string;
  week: number;
  totalWeeks: number;
  myRank: number;
  oppRank: number;
  tableLength: number;
  relCount: number;
  pointsGapToFirst: number;
}): CriticalReason | null {
  if (isDerbyMatch(ctx.myTeamName, ctx.oppTeamName)) return 'derby';
  if (ctx.kind === 'euro') {
    const isKnockout = !!ctx.stage && ctx.stage !== 'Lig';
    const isDecisiveLeague = ctx.stage === 'Lig' && (ctx.round ?? 0) >= 6;
    if (isKnockout || isDecisiveLeague) return 'euro_critical';
    return null;
  }
  if (ctx.kind === 'cup') {
    if (ctx.stage === 'Final' || ctx.stage === 'Yarı Final') return 'cup_final';
    return null;
  }
  const secondHalf = ctx.week >= Math.floor(ctx.totalWeeks * 0.5);
  const lateThird = ctx.week >= Math.floor(ctx.totalWeeks * 0.6);
  const finalFive = ctx.week >= ctx.totalWeeks - 5;
  const isTitleRace = (secondHalf && ctx.myRank <= 3 && ctx.oppRank <= 3) || (finalFive && (ctx.myRank <= 2 || ctx.pointsGapToFirst <= 4));
  const relStart = ctx.tableLength - ctx.relCount;
  const isRelegation = (lateThird && ctx.myRank >= relStart - 1 && ctx.oppRank >= relStart - 2) || (finalFive && ctx.myRank >= relStart - 1);
  if (isTitleRace) return 'title_race';
  if (isRelegation) return 'relegation';
  return null;
}

function evaluateCriticalMatchNewspaper(ctx: {
  phase: 'pre' | 'post';
  lang: LangCode;
  country: string;
  season: number;
  kind: 'league' | 'euro' | 'cup';
  stage?: string;
  round?: number;
  myTeamName: string;
  oppTeamName: string;
  myGoals?: number;
  oppGoals?: number;
  wonOnPens?: boolean;
  lostOnPens?: boolean;
  week: number;
  totalWeeks: number;
  myRank: number;
  oppRank: number;
  tableLength: number;
  relCount: number;
  pointsGapToFirst: number;
  trust: number;
  motmName?: string;
}): NewspaperIssue | null {
  const reason = detectCriticalReason(ctx);
  if (!reason) return null;

  const isTr = ctx.lang === 'tr';
  const myU = ctx.myTeamName.toUpperCase();
  const opp = ctx.oppTeamName;
  const reasonLabel =
    reason === 'derby' ? (isTr ? 'EZELİ DERBİ' : 'FIERCE DERBY')
    : reason === 'euro_critical' ? (isTr ? 'AVRUPA KRİTİK ELEME' : 'EUROPEAN DECIDER')
    : reason === 'title_race' ? (isTr ? 'ŞAMPİYONLUK YARIŞI' : 'TITLE RACE CLASH')
    : reason === 'relegation' ? (isTr ? 'KÜME DÜŞME HATTI' : 'RELEGATION CLASH')
    : (isTr ? 'KUPA FİNAL / YARI FİNAL' : 'CUP DECIDER');

  const [legend1, legend2] = pickClubLegends(ctx.myTeamName, ctx.country, ctx.week * 5 + (ctx.phase === 'post' ? 2 : 0));
  const editionMeta = isTr
    ? `SEZON ${ctx.season} • HAFTA ${ctx.week + 1} • SAYI #${ctx.season * 100 + ctx.week + 1}`
    : `SEASON ${ctx.season} • WEEK ${ctx.week + 1} • ISSUE #${ctx.season * 100 + ctx.week + 1}`;
  const legendRole = isTr ? `${ctx.myTeamName} Efsanesi` : `${ctx.myTeamName} Legend`;

  if (ctx.phase === 'pre') {
    const preHeadlinesTr: Record<CriticalReason, string[]> = {
      derby: [
        `NEFESLER TUTULDU! DEV DERBİDE ${myU} SAHNEYE ÇIKIYOR!`,
        `ŞEHİR İKİYE BÖLÜNDÜ! ${myU} EZELİ RAKİBİNİ BEKLİYOR!`,
        `DERBİ ATEŞİ YANDI! ${myU} TARAFTARI STADYUMA AKIN EDİYOR!`,
        `TARİHİ RANDEVU! ${myU} VE ${opp.toUpperCase()} KOZLARINI PAYLAŞIYOR!`,
      ],
      euro_critical: [
        `AVRUPA GECESİ! ${myU} TARİH YAZMAYA ÇIKIYOR!`,
        `KITA SAHNESİNDE DEV SINAV: ${myU} TUR PEŞİNDE!`,
        `IŞIKLAR YANDI! ${myU} AVRUPA'DA TAMAM MI DEVAM MI MAÇINDA!`,
      ],
      title_race: [
        `ZİRVE ALEV ALDI! ${myU} ŞAMPİYONLUK VİRAJINDA!`,
        `ALTIN PUANLAR! ${myU} KUPAYA YÜRÜMEK İÇİN SAHADA!`,
        `LİDERLİK SAVAŞI! ${myU} - ${opp.toUpperCase()} FİNAL GİBİ MAÇ!`,
      ],
      relegation: [
        `HAYAT MEMAT MAÇI! ${myU} LİGDE KALMA SAVAŞINDA!`,
        `SON ÇIKIŞ! ${myU} ALT SIRALARDAN KURTULMAK İÇİN SAHADA!`,
        `STADYUMDA ALARM ZİLLERİ: ${myU} BU MAÇI KAZANMAK ZORUNDA!`,
      ],
      cup_final: [
        `KUPA HEYECANI DORUKTA! ${myU} ZAFERE BİR ADIM UZAKTA!`,
        `KUPA GÜNÜ! ${myU} MÜZEYE YENİ ZAFER GETİRMEK İSTİYOR!`,
      ],
    };

    const preHeadlinesEn = [
      `BIG MATCH FEVER! ${myU} BRACE FOR DECISIVE CLASH!`,
      `ALL EYES ON THE PITCH: ${myU} TAKE ON ${opp.toUpperCase()}!`,
      `STAKES AT MAXIMUM! ${myU} READY FOR BLOCKBUSTER SHOWDOWN!`,
      `D-DAY ARRIVES! ${myU} LOOK TO MAKE A STATEMENT!`,
    ];

    const preLegend1Tr = [
      `"Bu formayı giydiğinizde böyle geceler için yaşarsınız. ${opp} karşısında ilk düdükten itibaren cesur oynayıp tribünü arkamıza almalıyız."`,
      `"Büyük maçlar ayaklarla değil, soğukkanlılık ve yürekle kazanılır. İlk 15 dakikada rakibe nefes aldırmazsak maç bizim elimize geçer."`,
      `"Benim dönemimde böyle maçlardan önce soyunma odasında tek bir kelime konuşulmazdı; herkes gözünden ne yapması gerektiğini anlardı. Bugün de aynı ruhu bekliyorum."`,
      `"${opp} kaliteli bir ekip ama bizim stadımızda kimse favori olamaz. Kanatları hızlı kullanıp ikinci topları toplarsak rakibi çözeriz."`,
      `"Taraftarın sesi 90 dakika susmayacak. Oyuncularımız tek bir ikili mücadeleden bile kaçmazsa bu akşam tarihi bir galibiyet alırız."`,
      `"Böyle kritik sınavlarda ilk golü bulan taraf maçın psikolojisini tamamen ele geçirir. Duran toplarda maksimum dikkat şart."`,
    ];

    const preLegend2Tr = [
      `"Kritik maçlarda hata payı yoktur. Orta sahada sakin kalıp savunmada disiplinli durursak kazanırız."`,
      `"Hocanın kulübeden yapacağı hamleler kadar sahadaki liderlerin oyunu yönlendirmesi de maçın kilidini açacak."`,
      `"Rakibin geçiş hücumlarına karşı stoperlerin mesafesini iyi koruması gerekiyor. Sabırlı oynarsak gol mutlaka gelir."`,
      `"Genç oyuncuların enerjisiyle tecrübeli isimlerin soğukkanlılığı birleşirse ${opp} karşısında üstünlük kurarız."`,
    ];

    const preFansTr = [
      `"Stadyum saatler öncesinden doldu! Bugün son düdüğe kadar savaşan bir takım görmek istiyoruz!"`,
      `"Atkılar havada, tezahüratlar sokakları inletiyor! Bu akşam ${opp} buradan puan alamaz!"`,
      `"Bütün hafta bu 90 dakikayı bekledik! Formanın hakkını verin, gerisini tribüne bırakın!"`,
      `"Koreografi hazır, sesimiz kısılana kadar destekleyeceğiz! Haydi ${ctx.myTeamName}!"`,
    ];

    const preLegend1En = [
      `"Nights like this are why you wear the badge. Start bravely against ${opp} and feed off the crowd."`,
      `"Big matches are won with composure as much as passion. Win the midfield duels early and dictate the tempo."`,
      `"In my playing days, we lived for fixtures of this magnitude. Be ruthless in both boxes and the night is ours."`,
      `"${opp} will try to frustrate us, so patience and sharp transitions will be decisive today."`,
    ];
    const preLegend2En = [
      `"Fine margins decide big games—stay compact defensively and take our chances."`,
      `"Set pieces and second-half substitutions could easily swing this tie."`,
      `"Keep cool heads in the opening 20 minutes; if we score first, the stadium will carry us home."`,
    ];
    const preFansEn = [
      `"The atmosphere outside the ground is electric already! Give us 90 minutes of pure passion!"`,
      `"Scarves up and voices ready—let’s make this stadium a fortress tonight!"`,
      `"We’ve waited all week for kick-off. Fight for every ball!"`,
    ];

    const subhead = isTr
      ? pick([
          `${ctx.myTeamName}, ${opp} karşısında sezonun kaderini çizecek 90 dakikaya çıkıyor. Kulüp efsaneleri maç öncesi konuştu.`,
          `Dev karşılaşma öncesi tüm gözler ${ctx.myTeamName} kampında. Camianın unutulmaz isimleri kritik sınavı değerlendirdi.`,
          `${opp} randevusu öncesi şehirde heyecan zirvede; ${legend1} ve ${legend2} galibiyetin şifrelerini paylaştı.`,
        ])
      : pick([
          `Club icons share their thoughts ahead of the crucial clash against ${opp}.`,
          `Anticipation reaches fever pitch as ${ctx.myTeamName} prepare to face ${opp}.`,
        ]);

    return {
      id: `np-pre-${ctx.season}-${ctx.week}-${ctx.kind}`, phase: 'pre', reason, reasonLabel, tone: 'preview',
      editionMeta, matchLine: `${ctx.myTeamName}  vs  ${opp}`,
      headline: isTr ? pick(preHeadlinesTr[reason]) : pick(preHeadlinesEn),
      subhead,
      legendName: legend1, legendRole,
      legendQuote: isTr ? pick(preLegend1Tr) : pick(preLegend1En),
      secondLegendName: legend2,
      secondLegendQuote: isTr ? pick(preLegend2Tr) : pick(preLegend2En),
      fanQuote: isTr ? pick(preFansTr) : pick(preFansEn),
      trustSnapshot: Math.round(ctx.trust),
    };
  }

  const myG = ctx.myGoals ?? 0;
  const opG = ctx.oppGoals ?? 0;
  const margin = myG - opG;
  const won = myG > opG || !!ctx.wonOnPens;
  const lost = myG < opG || !!ctx.lostOnPens;
  const isBigWin = won && margin >= 3;
  const isCrisis = lost && (ctx.trust < 42 || reason === 'relegation' || opG - myG >= 3);
  const tone: NewspaperTone = won ? 'win' : isCrisis ? 'crisis' : lost ? 'loss' : 'draw';
  const star = ctx.motmName || ctx.myTeamName;

  const postHeadlinesTr: Record<NewspaperTone, string[]> = {
    win: isBigWin
      ? [
          `GÖVDE GÖSTERİSİ! ${myU} RAKİBİNİ SAHADAN SİLDİ!`,
          `FARKLI ZAFER! ${myU}, ${opp.toUpperCase()} ENGELİNİ EZDİ GEÇTİ!`,
          `RESİTAL GECESİ! ${myU} TRİBÜNLERİ COŞTURDU!`,
        ]
      : [
          `TARİHİ ZAFER! ${myU} SAHAYI DAR ETTİ!`,
          `KRİTİK 3 PUAN! ${myU} BÜYÜK MAÇI SÖKTÜ ALDI!`,
          `ZAFER ÇIĞLIĞI! ${myU}, ${opp.toUpperCase()} KARŞISINDA GÜLDÜ!`,
        ],
    crisis: [
      `KRİZ DERİNLEŞİYOR! TRİBÜNLERDEN "İSTİFA" SESLERİ YÜKSELİYOR!`,
      `KABUS GECESİ! ${myU} TARAFTARI SABRINI KAYBETTİ!`,
      `ALARM ZİLLERİ ÇALIYOR! ${myU} AĞIR YARA ALDI!`,
    ],
    loss: [
      `ACI KAYIP! ${myU} KRİTİK VİRAJDA YARA ALDI`,
      `SOĞUK DUŞ! ${myU}, ${opp.toUpperCase()} KARŞISINDA TUTUNAMADI`,
      `BÜYÜK FIRSAT KAÇTI! ${myU} SAHADAN BOYNU BÜKÜK AYRILDI`,
    ],
    draw: [
      `NEFES KESEN MÜCADELEDE EŞİTLİK BOZULMADI`,
      `KAZANAN ÇIKMADI! ${myU} VE ${opp.toUpperCase()} PUANLARI PAYLAŞTI`,
      `SATRANÇ GİBİ 90 DAKİKA: FİLELERDE DENGE BOZULMADI`,
    ],
  };

  const postHeadlinesEn: Record<NewspaperTone, string[]> = {
    win: [`EPIC VICTORY! ${myU} RULE THE NIGHT!`, `STATEMENT WIN! ${myU} OVERPOWER ${opp.toUpperCase()}!`, `GLORY NIGHT! ${myU} CELEBRATE CRUCIAL TRIUMPH!`],
    crisis: [`CRISIS POINT! PRESSURE MOUNTS AFTER HEAVY DEFEAT!`, `ALARM BELLS RINGING AT ${myU}!`],
    loss: [`COSTLY SETBACK! ${myU} FALL SHORT`, `FRUSTRATING NIGHT FOR ${myU} AGAINST ${opp.toUpperCase()}`],
    draw: [`HONOURS EVEN IN TENSE SHOWDOWN`, `NOTHING TO SEPARATE ${myU} AND ${opp.toUpperCase()}`],
  };

  const postLegend1Tr: Record<NewspaperTone, string[]> = {
    win: [
      `"Helal olsun! Hocamız taktik tahtasında rakibi kilitledi, oyuncularımız armaya yakışan bir yürekle savaştı."`,
      `"İşte benim bildiğim ${ctx.myTeamName} budur! ${star} başta olmak üzere sahadaki herkes formasını terletti."`,
      `"Bu galibiyet sadece tabelada değil, zihinlerde de büyük bir kırılma yarattı. Rakibe top göstermeden kazandık."`,
    ],
    crisis: [
      `"Bu forma bu kadar teslimiyetçi bir oyunu kaldırmaz! Yönetim güveni %${Math.round(ctx.trust)} iken acil çözüm şart."`,
      `"Sahada ne bir oyun planı ne de reaksiyon vardı. Taraftarın öfkesi sonuna kadar haklı; radikal kararlar kapıda."`,
    ],
    loss: [
      `"Böyle kritik maçlarda detaylar belirleyici oluyor; yakaladığımız fırsatları değerlendiremeyince bedelini ödedik."`,
      `"İyi mücadele ettik ama savunmadaki basit anlık kopukluklar ${opp} gibi bir rakibe karşı affedilmiyor."`,
      `"Kaybetmek üzücü ama kafayı öne eğme lüksümüz yok. Hafta içinde hataları analiz edip güçlü bir dönüş yapmalıyız."`,
    ],
    draw: [
      `"İki takım da kaybetmemek için çok kontrollü oynadı. Galibiyeti kaçırdığımız anlar olsa da beraberlik değerli."`,
      `"Yüksek tempolu, sert bir satranç izledik. ${star} elinden geleni yaptı ama son vuruşlarda şans yanımızda değildi."`,
    ],
  };

  const postLegend2Tr: Record<NewspaperTone, string[]> = {
    win: [`"Bu galibiyet tüm rakiplere net bir mesaj oldu; artık herkes bizden çekiniyor."`, `"Kulübeden gelen hamleler maçın ritmini tamamen lehimize çevirdi, teknik ekibi tebrik ederim."`],
    crisis: [`"Oyuncu tercihleri ve taktik ısrar ciddi şekilde sorgulanıyor; bu gidişat acilen durdurulmalı."`, `"Yönetim kurulu bu skordan sonra teknik heyetten kapsamlı bir rapor isteyecektir."`],
    loss: [`"Oyuncu değişiklikleri ve oyun planı hafta içinde mutlaka masaya yatırılmalı."`, `"Bireysel hataları azaltmadığımız sürece büyük maçlarda istediğimiz sonuçları almak zorlaşır."`],
    draw: [`"Duran topları biraz daha etkili kullansaydık 3 puanı cebimize koyardık."`, `"Defansif organizasyon umut verici ama hücumda daha üretken olmamız gerekiyor."`],
  };

  const postFansTr: Record<NewspaperTone, string[]> = {
    win: [`"Stadyum yıkıldı! Bu futbolla önümüzde kimse duramaz!"`, `"Sabaha kadar kutlayacağız! ${star} helal olsun sana, bu taraftar sizinle gurur duyuyor!"`],
    crisis: [`"Sabır taştı! Tribünlerden yükselen istifa sesleri artık susmaz!"`, `"Bu arma bunu hak etmiyor! Ya toparlanın ya da görevi bırakın!"`],
    loss: [`"Canımız yandı ama küsme zamanı değil; sıradaki maçta telafi bekliyoruz!"`, `"Bazı oyuncular bu maçın ağırlığını kaldıramadı, hoca gerekeni yapmalı."`],
    draw: [`"Zor maçtı, galibiyet kıl payı kaçtı. Haftaya 3 puan şart!"`, `"Mücadele güzeldi ama son paslarda biraz daha sakin olsaydık kazanırdık."`],
  };

  const subhead = isTr
    ? pick([
        `${opp} karşısında gelen ${myG}-${opG}'lık skorun ardından camiada büyük yankı oluştu; ${star} maça damga vurdu.`,
        `90 dakika sonunda tabelada ${myG}-${opG} yazarken spor kamuoyu ${ctx.myTeamName}'in performansını ve ${star}'ın oyununu konuşuyor.`,
        `Nefeslerin tutulduğu mücadele ${myG}-${opG} sonuçlandı. Kulübün unutulmaz isimleri ${legend1} ve ${legend2} maçı yorumladı.`,
      ])
    : `A ${myG}-${opG} result against ${opp} sparks intense reaction; ${star} stood out.`;

  const postLegend1En: Record<NewspaperTone, string[]> = {
    win: [`"Outstanding tactical display—the players fought for every blade of grass."`, `"${star} led by example tonight. Performances like this define seasons."`],
    crisis: [`"Unacceptable collapse when it mattered most. Urgent answers are needed from the dugout."`, `"Trust is down to ${Math.round(ctx.trust)}%—something has to change immediately."`],
    loss: [`"Fine margins decided the night—the squad must respond immediately next week."`, `"We lacked ruthlessness in front of goal and paid the price against ${opp}."`],
    draw: [`"A fiercely contested point. Both defenses stood firm under immense pressure."`, `"Frustrating not to take all three points, yet staying unbeaten keeps momentum alive."`],
  };

  const postLegend2En: Record<NewspaperTone, string[]> = {
    win: [`"Statements like this win trophies."`, `"The bench impact in the second half completely turned the tide."`],
    crisis: [`"The board and supporters will rightly demand accountability after this."`],
    loss: [`"The tactical choices will rightly be scrutinized this week."`, `"Individual lapses cost us dearly at crucial moments."`],
    draw: [`"Better finishing on set pieces would have sealed the win."`],
  };

  const postFansEn: Record<NewspaperTone, string[]> = {
    win: [`"Pure joy in the stands! Keep this fire going!"`, `"What a night! ${star} was unstoppable!"`],
    crisis: [`"Enough is enough! This cannot go on!"`],
    loss: [`"Tough one to swallow, we demand a reaction next matchday."`],
    draw: [`"Hard-fought battle, we go again next week."`],
  };

  return {
    id: `np-post-${ctx.season}-${ctx.week}-${ctx.kind}`, phase: 'post', reason, reasonLabel, tone,
    editionMeta, matchLine: `${ctx.myTeamName}  ${myG} - ${opG}  ${opp}`, scoreBadge: `${myG} - ${opG}`,
    headline: isTr ? pick(postHeadlinesTr[tone]) : pick(postHeadlinesEn[tone]),
    subhead,
    legendName: legend1, legendRole,
    legendQuote: isTr ? pick(postLegend1Tr[tone]) : pick(postLegend1En[tone]),
    secondLegendName: legend2,
    secondLegendQuote: isTr ? pick(postLegend2Tr[tone]) : pick(postLegend2En[tone]),
    fanQuote: isTr ? pick(postFansTr[tone]) : pick(postFansEn[tone]),
    trustSnapshot: Math.round(ctx.trust),
  };
}
// ---------- GERÇEK GAZETE SAYFASI MODALI ----------
function NewspaperModal({ issue, lang, onClose }: { issue: NewspaperIssue | null; lang: LangCode; onClose: () => void }) {
  if (!issue) return null;
  const ink = '#18181B';
  const mutedInk = '#44403C';
  const paperBg = '#F4EFE6';
  const paperBox = '#EAE2D3';
  const accent =
    issue.tone === 'win' ? '#14532D'
    : issue.tone === 'crisis' ? '#991B1B'
    : issue.tone === 'loss' ? '#9A3412'
    : issue.tone === 'preview' ? '#1E3A8A'
    : '#334155';

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={s.modalBg}>
        <View style={{ backgroundColor: paperBg, borderRadius: 6, borderWidth: 2, borderColor: '#292524', maxHeight: '90%', overflow: 'hidden' }}>
          <ScrollView contentContainerStyle={{ padding: 16 }}>
            <View style={{ borderTopWidth: 3, borderBottomWidth: 1, borderColor: ink, paddingVertical: 4, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ color: mutedInk, fontSize: 10, fontWeight: '800', letterSpacing: 0.6 }}>{issue.editionMeta}</Text>
              <Text style={{ color: accent, fontSize: 10, fontWeight: '900', letterSpacing: 0.6 }}>
                {issue.editionTag || (issue.phase === 'pre' ? trText(lang, 'newsPreEd') : trText(lang, 'newsPostEd'))}
              </Text>
            </View>
            <View style={{ alignItems: 'center', paddingVertical: 10, borderBottomWidth: 3, borderColor: ink }}>
              <Text style={{ color: ink, fontSize: 26, fontWeight: '900', letterSpacing: 2.2, fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif' }}>
                {trText(lang, 'newsPaperBrand')}
              </Text>
              <View style={{ marginTop: 5, backgroundColor: accent, paddingHorizontal: 10, paddingVertical: 2 }}>
                <Text style={{ color: '#FAF8F5', fontSize: 10, fontWeight: '900', letterSpacing: 1.2 }}>★ {issue.reasonLabel} ★</Text>
              </View>
            </View>
            <View style={{ borderBottomWidth: 1, borderColor: '#78716C', paddingVertical: 8, alignItems: 'center', backgroundColor: paperBox, marginTop: 8 }}>
              <Text style={{ color: ink, fontSize: 14, fontWeight: '900', textAlign: 'center' }}>{issue.matchLine}</Text>
            </View>
            <Text style={{ color: accent, fontSize: 20, fontWeight: '900', lineHeight: 25, marginTop: 12, textAlign: 'center', fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif' }}>
              {issue.headline}
            </Text>
            <Text style={{ color: ink, fontSize: 13.5, lineHeight: 20, marginTop: 8, paddingBottom: 10, borderBottomWidth: 1, borderColor: '#A8A29E', fontWeight: '600' }}>
              {issue.subhead}
            </Text>
            <View style={{ marginTop: 10, padding: 10, backgroundColor: paperBox, borderLeftWidth: 4, borderLeftColor: accent }}>
              <Text style={{ color: accent, fontSize: 10, fontWeight: '900', letterSpacing: 0.8 }}>{trText(lang, 'newsLegendCol')}</Text>
              <Text style={{ color: ink, fontSize: 14, fontWeight: '900', marginTop: 2 }}>
                {issue.legendName} <Text style={{ color: mutedInk, fontSize: 11, fontWeight: '600' }}>({issue.legendRole})</Text>
              </Text>
              <Text style={{ color: '#292524', fontSize: 13, lineHeight: 19, marginTop: 4, fontStyle: 'italic' }}>{issue.legendQuote}</Text>
            </View>
            {issue.secondLegendName && issue.secondLegendQuote ? (
              <View style={{ marginTop: 8, padding: 10, backgroundColor: '#EFE8DA', borderLeftWidth: 3, borderLeftColor: '#57534E' }}>
                <Text style={{ color: '#57534E', fontSize: 10, fontWeight: '900' }}>
                  {trText(lang, 'newsSecondCol')} • {issue.secondLegendName.toUpperCase()}
                </Text>
                <Text style={{ color: '#292524', fontSize: 12.5, lineHeight: 18, marginTop: 3, fontStyle: 'italic' }}>{issue.secondLegendQuote}</Text>
              </View>
            ) : null}
            <View style={{ marginTop: 8, padding: 10, borderWidth: 1, borderColor: '#78716C', borderStyle: 'dashed', backgroundColor: '#FAF7F0' }}>
              <Text style={{ color: ink, fontSize: 10, fontWeight: '900' }}>{trText(lang, 'newsFanPulse')}</Text>
              <Text style={{ color: '#292524', fontSize: 12.5, lineHeight: 18, marginTop: 4 }}>{issue.fanQuote}</Text>
            </View>
            <Pressable onPress={onClose} style={{ marginTop: 14, backgroundColor: ink, paddingVertical: 12, borderRadius: 4, alignItems: 'center' }}>
              <Text style={{ color: paperBg, fontWeight: '900', fontSize: 14 }}>
                {issue.ctaLabel || (issue.phase === 'pre' ? trText(lang, 'newsKickoffBtn') : trText(lang, 'newsCloseBtn'))}
              </Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

function LanguageSelectScreen({ currentLang, onSelect }: { currentLang: LangCode; onSelect: (code: LangCode) => void }) {
  return (
    <SafeAreaView style={s.root}>
      <View style={{ padding: 18, paddingBottom: 10 }}>
        <View style={{ alignItems: 'center', marginBottom: 10 }}>
          <Image source={FTL_LOGO} style={{ width: 120, height: 120, borderRadius: 22 }} resizeMode="cover" />
        </View>
        <Text style={{ color: C.accent, fontSize: 12, fontWeight: '800', letterSpacing: 1.2 }}>FOOTBALL TEAM LEADER</Text>
        <Text style={{ color: C.text, fontSize: 24, fontWeight: '800', marginTop: 4 }}>{trText(currentLang, 'selectLangTitle')}</Text>
        <Text style={[s.dim, { marginTop: 4 }]}>{trText(currentLang, 'selectLangSub')}</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 14, gap: 10, paddingBottom: 40 }}>
        {LANGUAGES.map((item) => {
          const active = item.code === currentLang;
          return (
            <Pressable
              key={item.code}
              onPress={() => onSelect(item.code)}
              style={[s.card, { marginHorizontal: 0, flexDirection: 'row', alignItems: 'center', gap: 12 }, active && { borderColor: C.accent, backgroundColor: C.activeBg }]}
            >
              <Text style={{ fontSize: 24 }}>{(item.flag || '')}</Text>
              <View style={{ flex: 1 }}>
                <Text style={[s.title, { fontSize: 16 }]} numberOfLines={1}>{item.native}</Text>
                <Text style={s.dim} numberOfLines={1}>{item.region}</Text>
              </View>
              {active && <Text style={{ color: C.accent, fontWeight: '800', fontSize: 12 }}>✓</Text>}
            </Pressable>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

// ---------- DİL SEÇİMİ SONRASI TEMA SEÇİM EKRANI ----------
function ThemeSelectScreen({
  lang,
  current,
  onPick,
  onBack,
  onContinue,
}: {
  lang: LangCode;
  current: ThemeMode;
  onPick: (mode: ThemeMode) => void;
  onBack: () => void;
  onContinue: () => void;
}) {
  const options: { mode: ThemeMode; title: string; desc: string; pal: typeof DARK_C }[] = [
    { mode: 'dark', title: trText(lang, 'themeDark'), desc: trText(lang, 'themeDarkDesc'), pal: DARK_C },
    { mode: 'light', title: trText(lang, 'themeLight'), desc: trText(lang, 'themeLightDesc'), pal: LIGHT_C },
  ];
  return (
    <SafeAreaView style={s.root}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 14 }}>
          <Pressable onPress={onBack} style={s.miniGhost}>
            <Text style={[s.text, { fontSize: 13, fontWeight: '700' }]}>← {trText(lang, 'changeLang')}</Text>
          </Pressable>
          <View style={{ flex: 1 }} />
          <Image source={FTL_LOGO} style={{ width: 40, height: 40, borderRadius: 9 }} resizeMode="cover" />
        </View>
        <Text style={{ color: C.text, fontSize: 24, fontWeight: '800' }}>{trText(lang, 'themeTitle')}</Text>
        <Text style={[s.dim, { marginTop: 4, marginBottom: 16 }]}>{trText(lang, 'themeSub')}</Text>
        {options.map((o) => {
          const active = o.mode === current;
          return (
            <Pressable
              key={o.mode}
              onPress={() => onPick(o.mode)}
              style={[s.card, { marginHorizontal: 0, marginBottom: 12, borderWidth: 2 }, active && { borderColor: C.accent }]}
            >
              <View style={{ backgroundColor: o.pal.bg, borderRadius: 10, padding: 10, borderWidth: 1, borderColor: o.pal.line }}>
                <View style={{ backgroundColor: o.pal.card, borderRadius: 8, padding: 10, borderWidth: 1, borderColor: o.pal.line }}>
                  <View style={{ height: 8, width: '55%', borderRadius: 4, backgroundColor: o.pal.text, opacity: 0.85 }} />
                  <View style={{ height: 6, width: '35%', borderRadius: 3, backgroundColor: o.pal.dim, marginTop: 6 }} />
                  <View style={{ flexDirection: 'row', gap: 6, marginTop: 10 }}>
                    <View style={{ height: 18, flex: 1, borderRadius: 5, backgroundColor: o.pal.accent }} />
                    <View style={{ height: 18, flex: 1, borderRadius: 5, borderWidth: 1, borderColor: o.pal.line }} />
                  </View>
                </View>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10 }}>
                <View style={{ flex: 1 }}>
                  <Text style={[s.title, { fontSize: 16 }]}>{o.mode === 'dark' ? '🌙 ' : '☀️ '}{o.title}</Text>
                  <Text style={[s.dim, { marginTop: 2 }]}>{o.desc}</Text>
                </View>
                {active && <Text style={{ color: C.accent, fontWeight: '800', fontSize: 16 }}>✓</Text>}
              </View>
            </Pressable>
          );
        })}
        <Pressable onPress={onContinue} style={s.btn}>
          <Text style={s.btnText}>{trText(lang, 'continueBtn')}</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

function SquadSyncScreen({ lang }: { lang: LangCode }) {
  return (
    <SafeAreaView style={[s.root, { alignItems: 'center', justifyContent: 'center', padding: 24 }]}>
      <Image source={FTL_LOGO} style={{ width: 120, height: 120, borderRadius: 22 }} resizeMode="cover" />
      <Text style={[s.title, { marginTop: 18 }]}>{trText(lang, 'squadSync')}</Text>
      <Text style={[s.dim, { marginTop: 6, textAlign: 'center' }]}>{trText(lang, 'squadSyncSub')}</Text>
    </SafeAreaView>
  );
}

// ---------- DİL SEÇİMİ SONRASI KARİYER PROFİLİ EKRANI ----------
function CareerProfileScreen({
  lang,
  identity,
  onChangeIdentity,
  onBackToLang,
  onContinue,
}: {
  lang: LangCode;
  identity: CareerProfileIdentity;
  onChangeIdentity: (next: CareerProfileIdentity) => void;
  onBackToLang: () => void;
  onContinue: () => void;
}) {
  const leagueCountries = Array.from(new Set(LEAGUES.map((l) => l.country)));
  const extraCountries = ['Brezilya', 'Arjantin', 'Uruguay', 'Fas'];
  const nations = Array.from(new Set([...leagueCountries, ...extraCountries]));

  const isValid =
    identity.firstName.trim().length > 0 &&
    identity.lastName.trim().length > 0 &&
    identity.age >= 18 &&
    identity.age <= 75 &&
    identity.nationality.trim().length > 0;

  return (
    <SafeAreaView style={s.root}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={{ padding: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: C.line }}>
          <Pressable onPress={onBackToLang} style={s.miniGhost}>
            <Text style={[s.text, { fontSize: 13, fontWeight: '700' }]}>← {trText(lang, 'changeLang')}</Text>
          </Pressable>
          <Text style={[s.title, { fontSize: 17 }]}>{trText(lang, 'profileTitle')}</Text>
          <View style={{ width: 64 }} />
        </View>

        <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 36 }} keyboardShouldPersistTaps="handled">
          <Text style={s.dim}>{trText(lang, 'profileSub')}</Text>

          <View style={[s.card, { marginHorizontal: 0, gap: 10 }]}>
            <Text style={[s.dim, { fontWeight: '700' }]}>{trText(lang, 'firstNameLbl')}</Text>
            <TextInput
              value={identity.firstName}
              onChangeText={(firstName) => onChangeIdentity({ ...identity, firstName })}
              placeholder={trText(lang, 'firstNameLbl')}
              placeholderTextColor={C.dim}
              style={s.searchInputBox}
            />

            <Text style={[s.dim, { fontWeight: '700' }]}>{trText(lang, 'lastNameLbl')}</Text>
            <TextInput
              value={identity.lastName}
              onChangeText={(lastName) => onChangeIdentity({ ...identity, lastName })}
              placeholder={trText(lang, 'lastNameLbl')}
              placeholderTextColor={C.dim}
              style={s.searchInputBox}
            />

            <Text style={[s.dim, { fontWeight: '700' }]}>{trText(lang, 'ageLbl')}</Text>
            <TextInput
              value={identity.age ? String(identity.age) : ''}
              onChangeText={(txt) => {
                const digits = txt.replace(/[^0-9]/g, '');
                const parsed = parseInt(digits, 10);
                onChangeIdentity({ ...identity, age: Number.isNaN(parsed) ? 0 : parsed });
              }}
              keyboardType="number-pad"
              maxLength={2}
              placeholder="35"
              placeholderTextColor={C.dim}
              style={s.searchInputBox}
            />

            <Text style={[s.dim, { fontWeight: '700' }]}>{trText(lang, 'nationalityLbl')}</Text>
            <View style={s.chipWrap}>
              {nations.map((nat) => (
                <Chip
                  key={nat}
                  label={`${(COUNTRY_FLAGS[nat] || '')} ${tCountryName(lang, nat)}`}
                  on={identity.nationality === nat}
                  onPress={() => onChangeIdentity({ ...identity, nationality: nat })}
                />
              ))}
            </View>
          </View>

          <Pressable
            disabled={!isValid}
            onPress={onContinue}
            style={[s.btn, !isValid && { opacity: 0.4 }]}
          >
            <Text style={s.btnText}>{trText(lang, 'continueBtn')}</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ---------- ORTAK DETAYLI PUAN TABLOSU BİLEŞENİ (#, Takım, O, G, B, M, A, Y, AV, P) ----------
function StandingsTable({
  rows,
  highlightTeamId,
  onSelectTeam,
  getZoneColor,
  ptsColor = C.text,
  leagueId,
}: {
  rows: Row[];
  highlightTeamId?: string | null;
  onSelectTeam?: (teamId: string) => void;
  getZoneColor?: (rank: number) => string | undefined;
  ptsColor?: string;
  leagueId?: string;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      <View style={{ minWidth: 500 }}>
        <View style={[s.row, { borderBottomWidth: 1, borderBottomColor: C.line, paddingVertical: 7, backgroundColor: C.bg }]}>
          <Text style={[s.cellN, s.dim, { fontSize: 11, fontWeight: '800', width: 26 }]}>#</Text>
          <Text style={[s.dim, { flex: 1, fontSize: 11, fontWeight: '800', minWidth: 150 }]}>Takım</Text>
          <Text style={[s.dim, { width: 28, textAlign: 'center', fontSize: 11, fontWeight: '800' }]}>O</Text>
          <Text style={[s.dim, { width: 28, textAlign: 'center', fontSize: 11, fontWeight: '800' }]}>G</Text>
          <Text style={[s.dim, { width: 28, textAlign: 'center', fontSize: 11, fontWeight: '800' }]}>B</Text>
          <Text style={[s.dim, { width: 28, textAlign: 'center', fontSize: 11, fontWeight: '800' }]}>M</Text>
          <Text style={[s.dim, { width: 32, textAlign: 'center', fontSize: 11, fontWeight: '800' }]}>A</Text>
          <Text style={[s.dim, { width: 32, textAlign: 'center', fontSize: 11, fontWeight: '800' }]}>Y</Text>
          <Text style={[s.dim, { width: 38, textAlign: 'center', fontSize: 11, fontWeight: '800' }]}>AV</Text>
          <Text style={[s.dim, { width: 38, textAlign: 'right', fontSize: 11, fontWeight: '800' }]}>P</Text>
        </View>
        {rows.map((r, i) => {
          const rank = i + 1;
          const zc = getZoneColor ? getZoneColor(rank) : undefined;
          const isMe = !!highlightTeamId && r.teamId === highlightTeamId;
          const gdLabel = r.gd > 0 ? `+${r.gd}` : `${r.gd}`;
          return (
            <View
              key={r.teamId}
              style={[
                s.row,
                isMe && { backgroundColor: C.activeBg },
                { borderLeftWidth: 3, borderLeftColor: zc || 'transparent', paddingLeft: 6 },
              ]}
            >
              <Text style={[s.cellN, { color: zc || C.text, fontWeight: zc || isMe ? '800' : '500', width: 26, fontSize: 13 }]}>{rank}</Text>
              <Pressable
                disabled={!onSelectTeam}
                onPress={() => onSelectTeam && onSelectTeam(r.teamId)}
                style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 9, marginRight: 6, minWidth: 150 }}
              >
                <TeamShield teamName={r.name} size={42} leagueId={leagueId} />
                <Text style={[s.text, { flex: 1, fontSize: 13, fontWeight: isMe ? '800' : '600' }]} numberOfLines={1}>
                  {r.name}
                </Text>
              </Pressable>
              <Text style={[s.text, { width: 28, textAlign: 'center', fontSize: 12 }]}>{r.p}</Text>
              <Text style={[s.text, { width: 28, textAlign: 'center', fontSize: 12, color: r.w > 0 ? C.good : C.text }]}>{r.w}</Text>
              <Text style={[s.text, { width: 28, textAlign: 'center', fontSize: 12 }]}>{r.d}</Text>
              <Text style={[s.text, { width: 28, textAlign: 'center', fontSize: 12, color: r.l > 0 ? C.warn : C.text }]}>{r.l}</Text>
              <Text style={[s.text, { width: 32, textAlign: 'center', fontSize: 12 }]}>{r.gf}</Text>
              <Text style={[s.text, { width: 32, textAlign: 'center', fontSize: 12 }]}>{r.ga}</Text>
              <Text style={[s.text, { width: 38, textAlign: 'center', fontSize: 12, fontWeight: '700', color: r.gd > 0 ? C.good : r.gd < 0 ? C.warn : C.dim }]}>{gdLabel}</Text>
              <Text style={[s.text, { width: 38, textAlign: 'right', fontSize: 13, fontWeight: '800', color: isMe ? C.accent : ptsColor }]}>{r.pts}</Text>
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}

// ---------- VERİ BANKASI SEKMESİ ----------
function DataBankView({
  g,
  me,
  myLeague,
  myTable,
  lang,
  onSelectTeam,
}: {
  g: Game;
  me: Team;
  myLeague: League;
  myTable: Row[];
  lang: LangCode;
  onSelectTeam: (teamId: string) => void;
}) {
  const [section, setSection] = useState<DataBankSection>('ligler');
  const [selectedLeagueId, setSelectedLeagueId] = useState<string>(myLeague.id);
  const [leagueSub, setLeagueSub] = useState<LeagueSection>('tablo');
  const [selectedEuroCup, setSelectedEuroCup] = useState<CupType>(g.euro?.cup || 'UCL');
  const [euroSub, setEuroSub] = useState<'tablo' | 'fikstur' | 'gol' | 'asist' | 'katsayi'>('tablo');
  const [qualGroupTab, setQualGroupTab] = useState<string>('A');

  const cycle = hydrateIntlCycle(g.intlCycle, g.season);
  const selectedLeagueObj = LEAGUES.find((l) => l.id === selectedLeagueId) || myLeague;

  const isMyLeague = selectedLeagueObj.id === myLeague.id;
  const leagueSnap = g.worldLeagues?.[selectedLeagueObj.id];
  const displayRows: Row[] = isMyLeague
    ? myTable
    : (leagueSnap?.rows || selectedLeagueObj.teams.map((seed, idx) => ({ teamId: `${selectedLeagueObj.id}-${idx}`, name: seed.name, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, gd: 0, pts: 0 })));

  const displayScorers = isMyLeague
    ? g.teams.flatMap((tm) => tm.players.map((p) => ({ id: p.id, name: p.name, teamName: tm.name, pos: p.pos, goals: p.goals, assists: p.assists }))).filter((x) => x.goals > 0).sort((a, b) => b.goals - a.goals || b.assists - a.assists).slice(0, 15)
    : (leagueSnap?.topStats || []).filter((x) => x.goals > 0).sort((a, b) => b.goals - a.goals || b.assists - a.assists).slice(0, 15);

  const displayAssisters = isMyLeague
    ? g.teams.flatMap((tm) => tm.players.map((p) => ({ id: p.id, name: p.name, teamName: tm.name, pos: p.pos, goals: p.goals, assists: p.assists }))).filter((x) => x.assists > 0).sort((a, b) => b.assists - a.assists || b.goals - a.goals).slice(0, 15)
    : (leagueSnap?.topStats || []).filter((x) => x.assists > 0).sort((a, b) => b.assists - a.assists || b.goals - a.goals).slice(0, 15);

  const buildEuroCupStandingsAndStats = (cupKey: CupType) => {
    const meta = CUP_META[cupKey];
    const coeffRules = EURO_COEFF_MATCH[cupKey];
    const topLeagues = LEAGUES.filter((l) => !l.isSecondDiv);

    if (g.euro && g.euro.cup === cupKey) {
      const tbl = euroLeagueTable(g.euro, [me, ...g.teams, ...(g.worldTeams || [])]);
      const playersPool = [me, ...g.euro.rivals].flatMap((tm) =>
        tm.players.map((p) => ({ id: p.id, name: p.name, teamName: tm.name, goals: p.euGoals, assists: p.euAssists }))
      );
      const fixtures = [...g.euro.leagueMatches, ...g.euro.knockout].map((m, idx) => {
        const hName =
          m.home === me.id ? me.name
          : g.teams.find((t) => t.id === m.home)?.name
          || g.euro!.rivals.find((r) => r.id === m.home)?.name
          || m.home;
        const aName =
          m.away === me.id ? me.name
          : g.teams.find((t) => t.id === m.away)?.name
          || g.euro!.rivals.find((r) => r.id === m.away)?.name
          || m.away;
        return {
          id: `eu-fx-${idx}`,
          week: m.week,
          stage: m.stage === 'Lig' ? `MD ${(m.round ?? 0) + 1}` : `${m.stage || ''}${m.leg ? ` (${m.leg})` : ''}`,
          homeName: hName,
          awayName: aName,
          homeId: m.home,
          awayId: m.away,
          hg: m.hg,
          ag: m.ag,
        };
      });

      const derivedCountryPts: Record<string, number> = {};
      topLeagues.forEach((l) => { derivedCountryPts[l.id] = 0; });
      tbl.forEach((row) => {
        const lgMatch = topLeagues.find((l) => l.teams.some((sd) => sd.name === row.name));
        if (lgMatch && row.p > 0) {
          const ptsFromRow = row.w * coeffRules.win + row.d * coeffRules.draw + row.l * coeffRules.loss;
          derivedCountryPts[lgMatch.id] = +((derivedCountryPts[lgMatch.id] || 0) + ptsFromRow).toFixed(2);
        }
      });

      return {
        rows: tbl,
        fixtures,
        scorers: playersPool.filter((x) => x.goals > 0).sort((a, b) => b.goals - a.goals || b.assists - a.assists).slice(0, 15),
        assisters: playersPool.filter((x) => x.assists > 0).sort((a, b) => b.assists - a.assists || b.goals - a.goals).slice(0, 15),
        countryPts: derivedCountryPts,
      };
    }

    const candidates36: { name: string; rating: number; country: string; leagueId: string }[] = [];
    const seenNames = new Set<string>();
    const findLeagueForTeam = (tName: string) =>
      topLeagues.find((l) => l.teams.some((sd) => sd.name === tName)) || topLeagues[0];

    if (g.season === 1) {
      SEASON_1_POOL_BY_CUP[cupKey].forEach((entry) => {
        if (candidates36.length >= 36) return;
        if (!seenNames.has(entry.name)) {
          seenNames.add(entry.name);
          const lg = topLeagues.find((l) => l.country === entry.country) || findLeagueForTeam(entry.name);
          candidates36.push({ name: entry.name, rating: entry.rating, country: entry.country, leagueId: lg.id });
        }
      });
    }

    const tiers = [
      topLeagues.flatMap((l) => l.teams.map((sd) => ({ name: sd.name, rating: sd.rating, country: l.country, leagueId: l.id }))).filter((x) => x.rating >= meta.minR && x.rating <= meta.maxR),
      topLeagues.flatMap((l) => l.teams.map((sd) => ({ name: sd.name, rating: sd.rating, country: l.country, leagueId: l.id }))).sort((a, b) => b.rating - a.rating),
    ];
    for (const pool of tiers) {
      for (const item of shuffle(pool)) {
        if (candidates36.length >= 36) break;
        if (!seenNames.has(item.name)) {
          seenNames.add(item.name);
          candidates36.push(item);
        }
      }
      if (candidates36.length >= 36) break;
    }

    const countryPtsFromSuccess: Record<string, number> = {};
    topLeagues.forEach((l) => { countryPtsFromSuccess[l.id] = 0; });

    const rows: Row[] = candidates36.map((sd, idx) => {
      const seedNum = hashStr(`${cupKey}-${sd.name}-${g.week}`);
      const p = Math.min(8, g.week);
      const strFactor = clamp((sd.rating - meta.minR + 5) / 14, 0.2, 0.9);
      let w = 0, d = 0, l = 0, gf = 0, ga = 0;
      for (let m = 0; m < p; m++) {
        const rVal = ((seedNum + m * 37) % 100) / 100;
        const sc = Math.max(0, Math.round(strFactor * 1.9 + ((seedNum + m * 13) % 3) - 1));
        const cn = Math.max(0, Math.round((1 - strFactor) * 1.5 + ((seedNum + m * 19) % 2)));
        gf += sc; ga += cn;
        if (sc > cn || (sc === cn && rVal < strFactor * 0.45)) w += 1;
        else if (sc === cn || rVal < 0.28) d += 1;
        else l += 1;
      }
      const successPts = w * coeffRules.win + d * coeffRules.draw + l * coeffRules.loss;
      countryPtsFromSuccess[sd.leagueId] = +((countryPtsFromSuccess[sd.leagueId] || 0) + successPts).toFixed(2);
      return { teamId: `${cupKey}-${idx}`, name: sd.name, p, w, d, l, gf, ga, gd: gf - ga, pts: w * 3 + d };
    }).sort((a, b) => b.pts - a.pts || b.gd - a.gd || b.gf - a.gf);

    const fixtures: { id: string; week: number; stage: string; homeName: string; awayName: string; homeId?: string; awayId?: string; hg?: number; ag?: number }[] = [];
    for (let r = 0; r < Math.min(8, Math.max(1, g.week + 1)); r++) {
      for (let i = 0; i < 6; i++) {
        const hTeam = candidates36[(i * 2 + r) % candidates36.length];
        const aTeam = candidates36[(i * 2 + r + 1) % candidates36.length];
        if (!hTeam || !aTeam || hTeam.name === aTeam.name) continue;
        const played = r < g.week;
        const scH = played ? ((hashStr(`fxh-${cupKey}-${r}-${i}`) + g.week) % 4) : undefined;
        const scA = played ? ((hashStr(`fxa-${cupKey}-${r}-${i}`) + g.week) % 3) : undefined;
        fixtures.push({
          id: `fx-${cupKey}-${r}-${i}`,
          week: r,
          stage: `MD ${r + 1}`,
          homeName: hTeam.name,
          awayName: aTeam.name,
          hg: scH,
          ag: scA,
        });
      }
    }

    const worldPool = (g.worldTeams || g.teams).filter((tm) => tm.rating >= meta.minR - 2 && tm.rating <= meta.maxR + 2);
    const statList: { id: string; name: string; teamName: string; goals: number; assists: number }[] = [];
    worldPool.slice(0, 12).forEach((tm, tIdx) => {
      tm.players.filter((pl) => pl.pos !== 'KL').slice(0, 2).forEach((pl, pIdx) => {
        const gCount = g.week > 0 ? ((hashStr(`${cupKey}-${pl.id}-${g.week}`) + tIdx + pIdx) % (Math.min(6, Math.max(2, Math.floor(g.week / 2))) + 1)) : 0;
        const aCount = g.week > 0 ? ((hashStr(`ast-${cupKey}-${pl.id}-${g.week}`) + pIdx) % 4) : 0;
        statList.push({ id: `${cupKey}-${pl.id}`, name: pl.name, teamName: tm.name, goals: gCount, assists: aCount });
      });
    });

    return {
      rows,
      fixtures,
      scorers: statList.filter((x) => x.goals > 0).sort((a, b) => b.goals - a.goals || b.assists - a.assists).slice(0, 15),
      assisters: statList.filter((x) => x.assists > 0).sort((a, b) => b.assists - a.assists || b.goals - a.goals).slice(0, 15),
      countryPts: countryPtsFromSuccess,
    };
  };

  const renderTournamentPanel = (kind: IntlKind) => {
    const isActiveCycle = cycle.activeKind === kind;
    const history = kind === 'WC' ? cycle.wcHistory : cycle.euroHistory;
    const nextYearForKind = isActiveCycle ? cycle.targetYear : cycle.targetYear + 2;
    const title = kind === 'WC' ? trText(lang, 'dbWorldCup') : trText(lang, 'dbEuroChamp');
    const activeKindName = cycle.activeKind === 'WC' ? trText(lang, 'dbWorldCup') : trText(lang, 'dbEuroChamp');
    const formatBadge = kind === 'WC'
      ? `48 ${trText(lang, 'dbTeamsWord')} • 12 ${trText(lang, 'dbGroupWord')} (A-L) → R32 → Final`
      : `24 ${trText(lang, 'dbTeamsWord')} • 6 ${trText(lang, 'dbGroupWord')} (A-F) → R16 → Final`;

    const availQualGroups = Object.keys(cycle.qualGroups).sort();
    const activeGroup = availQualGroups.includes(qualGroupTab) ? qualGroupTab : (availQualGroups[0] || 'A');
    const groupMatches = cycle.qualMatches.filter((m) => m.group === activeGroup);
    const matchdays = Array.from(new Set(groupMatches.map((m) => m.md))).sort((a, b) => a - b);

    return (
      <View>
        <View style={[s.card, { marginHorizontal: 0, marginBottom: 12, borderColor: kind === 'WC' ? '#FACC15' : C.accent }]}>
          <Text style={[s.title, { color: kind === 'WC' ? '#FACC15' : C.accent }]}>{title} ({nextYearForKind})</Text>
          <Text style={[s.text, { fontSize: 12, fontWeight: '700', marginTop: 4, color: C.good }]}>{formatBadge}</Text>
          <Text style={[s.dim, { marginTop: 4 }]}>
            {trText(lang, 'dbNextCycle', { kind: activeKindName, year: cycle.targetYear })}
          </Text>
          <Text style={[s.dim, { marginTop: 4 }]}>
            {isActiveCycle
              ? `${trText(lang, 'dbQualStage')}: ${cycle.qualMdPlayed}/${cycle.totalQualMds} (${availQualGroups.length * 4} ${trText(lang, 'dbTeamsWord')})`
              : `${nextYearForKind}`}
          </Text>
        </View>

        {isActiveCycle && (
          <View style={{ marginBottom: 14 }}>
            <Text style={[s.title, { fontSize: 15, marginBottom: 8 }]}>{trText(lang, 'dbQualStage')}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
              <View style={s.chipWrap}>
                {availQualGroups.map((grp) => (
                  <Chip
                    key={grp}
                    label={`${trText(lang, 'dbGroupWord')} ${grp}`}
                    on={activeGroup === grp}
                    onPress={() => setQualGroupTab(grp)}
                  />
                ))}
              </View>
            </ScrollView>

            <View style={[s.card, { marginHorizontal: 0, marginBottom: 10 }]}>
              <Text style={[s.title, { fontSize: 14, color: C.accent, marginBottom: 6 }]}>
                {trText(lang, 'dbGroupWord')} {activeGroup} • {trText(lang, 'secTable')}
              </Text>
              {buildQualTable(cycle.qualGroups[activeGroup] || [], cycle.qualMatches, activeGroup).map((row, idx) => {
                const nat = NATION_BY_ID.get(row.teamId);
                return (
                  <View key={row.teamId} style={[s.row, { borderLeftWidth: 3, borderLeftColor: idx < 2 ? C.good : idx === 2 ? C.sec : 'transparent', paddingLeft: 6 }]}>
                    <Text style={[s.cellN, { color: idx < 2 ? C.good : idx === 2 ? C.sec : C.dim, fontWeight: '700' }]}>{idx + 1}</Text>
                    <Text style={[s.cellName, s.text]} numberOfLines={1}>
                      {(nat?.flag || '')} {tCountryName(lang, nat?.countryKey || row.teamId)}
                    </Text>
                    <Text style={[s.cell, s.text]}>{row.p}</Text>
                    <Text style={[s.cell, s.text]}>{row.gd}</Text>
                    <Text style={[s.cell, s.text, { fontWeight: '800' }]}>{row.pts}</Text>
                  </View>
                );
              })}
            </View>

            <View style={[s.card, { marginHorizontal: 0 }]}>
              <Text style={[s.title, { fontSize: 14, color: C.good, marginBottom: 8 }]}>
                {trText(lang, 'dbGroupWord')} {activeGroup} • {trText(lang, 'dbQualFixtures')}
              </Text>
              {matchdays.map((mdNum) => {
                const mdMatches = groupMatches.filter((m) => m.md === mdNum);
                const isNextMd = mdNum === cycle.qualMdPlayed + 1;
                return (
                  <View
                    key={`${activeGroup}-md-${mdNum}`}
                    style={{
                      marginBottom: 8,
                      padding: 8,
                      borderRadius: 8,
                      backgroundColor: C.bg,
                      borderWidth: 1,
                      borderColor: isNextMd ? C.accent : C.line,
                    }}
                  >
                    <Text style={[s.dim, { fontSize: 11, fontWeight: '800', color: isNextMd ? C.accent : C.dim, marginBottom: 4 }]}>
                      {trText(lang, 'dbMatchdayWord')} {mdNum}
                    </Text>
                    {mdMatches.map((m) => {
                      const hNat = NATION_BY_ID.get(m.home);
                      const aNat = NATION_BY_ID.get(m.away);
                      const played = m.hg !== undefined && m.ag !== undefined;
                      return (
                        <View key={m.id} style={[s.row, { paddingVertical: 5 }]}>
                          <Text style={[s.cellName, s.text, { fontSize: 13 }]} numberOfLines={1}>
                            {(hNat?.flag || '')} {tCountryName(lang, hNat?.countryKey || m.home)}
                          </Text>
                          <Text
                            style={{
                              minWidth: 52,
                              textAlign: 'center',
                              fontWeight: '800',
                              fontSize: 13,
                              color: played ? C.good : C.dim,
                            }}
                          >
                            {played ? `${m.hg} - ${m.ag}` : 'vs'}
                          </Text>
                          <Text style={[s.cellName, s.text, { fontSize: 13, textAlign: 'right' }]} numberOfLines={1}>
                            {tCountryName(lang, aNat?.countryKey || m.away)} {(aNat?.flag || '')}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                );
              })}
            </View>
          </View>
        )}

        <Text style={[s.title, { fontSize: 15, marginBottom: 8 }]}>{trText(lang, 'dbFinalsHistory')}</Text>
        {history.length === 0 ? (
          <View style={[s.card, { marginHorizontal: 0, marginBottom: 12 }]}>
            <Text style={s.dim}>{trText(lang, 'dbNoFinalsYet', { year: nextYearForKind })}</Text>
          </View>
        ) : (
          history.map((ed) => {
            const ch = NATION_BY_ID.get(ed.championId);
            const ru = NATION_BY_ID.get(ed.runnerUpId);
            const fin = ed.knockout.find((m) => m.stage === 'Final');
            const sfs = ed.knockout.filter((m) => m.stage === 'Yarı Final');
            const grpCount = Object.keys(ed.groups || {}).length;
            return (
              <View key={`${ed.kind}-${ed.year}`} style={[s.card, { marginHorizontal: 0, marginBottom: 10, borderColor: '#FACC15' }]}>
                <Text style={[s.title, { color: '#FACC15', fontSize: 16 }]}>
                  🏆 {title} {ed.year}: {(ch?.flag || '')} {tCountryName(lang, ch?.countryKey || '')}
                </Text>
                <Text style={[s.dim, { fontSize: 11, marginTop: 2 }]}>
                  {grpCount * 4} {trText(lang, 'dbTeamsWord')} • {grpCount} {trText(lang, 'dbGroupWord')}
                </Text>
                {fin && (
                  <Text style={[s.text, { fontSize: 13, fontWeight: '700', marginTop: 6 }]}>
                    Final: {(NATION_BY_ID.get(fin.home)?.flag || '')} {tCountryName(lang, NATION_BY_ID.get(fin.home)?.countryKey || '')} {fin.hg}-{fin.ag}
                    {fin.penH !== undefined ? ` (${fin.penH}-${fin.penA} P)` : ''} {(NATION_BY_ID.get(fin.away)?.flag || '')} {tCountryName(lang, NATION_BY_ID.get(fin.away)?.countryKey || '')}
                  </Text>
                )}
                {sfs.map((sf) => (
                  <Text key={sf.id} style={[s.dim, { fontSize: 12, marginTop: 2 }]}>
                    SF: {(NATION_BY_ID.get(sf.home)?.flag || '')} {tCountryName(lang, NATION_BY_ID.get(sf.home)?.countryKey || '')} {sf.hg}-{sf.ag}
                    {sf.penH !== undefined ? ` (${sf.penH}-${sf.penA} P)` : ''} {(NATION_BY_ID.get(sf.away)?.flag || '')} {tCountryName(lang, NATION_BY_ID.get(sf.away)?.countryKey || '')}
                  </Text>
                ))}
                <Text style={[s.dim, { marginTop: 4 }]}>2.: {(ru?.flag || '')} {tCountryName(lang, ru?.countryKey || '')}</Text>
              </View>
            );
          })
        )}
      </View>
    );
  };

  const uclCupData = buildEuroCupStandingsAndStats('UCL');
  const uelCupData = buildEuroCupStandingsAndStats('UEL');
  const ueclCupData = buildEuroCupStandingsAndStats('UECL');
  const activeEuroCupData = selectedEuroCup === 'UCL' ? uclCupData : selectedEuroCup === 'UEL' ? uelCupData : ueclCupData;

  const combinedCountryPts: Record<string, number> = {};
  LEAGUES.filter((l) => !l.isSecondDiv).forEach((lg) => {
    const pUcl = uclCupData.countryPts[lg.id] ?? 0;
    const pUel = uelCupData.countryPts[lg.id] ?? 0;
    const pUecl = ueclCupData.countryPts[lg.id] ?? 0;
    const storedPts = g.countryPoints?.[lg.id] ?? 0;
    const sumOfAllThreeCups = +(pUcl + pUel + pUecl).toFixed(2);
    combinedCountryPts[lg.id] = +(sumOfAllThreeCups + storedPts).toFixed(2);
  });

  const euroCoeffRanking = [...LEAGUES.filter((l) => !l.isSecondDiv)].sort((a, b) => {
    const pa = combinedCountryPts[a.id] ?? 0;
    const pb = combinedCountryPts[b.id] ?? 0;
    if (pb !== pa) return pb - pa;
    const qa = getLeagueQuota(g, a), qb = getLeagueQuota(g, b);
    return (qb.ucl * 100 + qb.uel * 10 + qb.uecl) - (qa.ucl * 100 + qa.uel * 10 + qa.uecl);
  });

  return (
    <View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
        <View style={s.chipWrap}>
          <Chip label={trText(lang, 'dbLeagues')} on={section === 'ligler'} onPress={() => setSection('ligler')} />
          <Chip label={trText(lang, 'dbEuroCups')} on={section === 'avrupa_kupalari'} onPress={() => setSection('avrupa_kupalari')} />
          <Chip label={trText(lang, 'dbWorldCup')} on={section === 'dunya'} onPress={() => setSection('dunya')} />
          <Chip label={trText(lang, 'dbEuroChamp')} on={section === 'avrupa'} onPress={() => setSection('avrupa')} />
          <Chip label={trText(lang, 'dbNationalPlayers')} on={section === 'milli_oyuncular'} onPress={() => setSection('milli_oyuncular')} />
        </View>
      </ScrollView>

      {section === 'ligler' && (
        <View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
            <View style={s.chipWrap}>
              {LEAGUES.map((lg) => (
                <Chip
                  key={lg.id}
                  label={`${(COUNTRY_FLAGS[lg.country] || '')} ${tLeagueName(lang, lg)}`}
                  on={selectedLeagueId === lg.id}
                  onPress={() => setSelectedLeagueId(lg.id)}
                />
              ))}
            </View>
          </ScrollView>

          <View style={[s.chipWrap, { marginBottom: 10 }]}>
            <Chip label={trText(lang, 'secTable')} on={leagueSub === 'tablo'} onPress={() => setLeagueSub('tablo')} />
            <Chip label={trText(lang, 'secGoals')} on={leagueSub === 'gol'} onPress={() => setLeagueSub('gol')} />
            <Chip label={trText(lang, 'secAssists')} on={leagueSub === 'asist'} onPress={() => setLeagueSub('asist')} />
          </View>

          <View style={[s.card, { marginHorizontal: 0 }]}>
            <Text style={[s.title, { fontSize: 15, marginBottom: 8 }]}>
              {(COUNTRY_FLAGS[selectedLeagueObj.country] || '')} {tLeagueName(lang, selectedLeagueObj)}
            </Text>

            {leagueSub === 'tablo' && (
              <StandingsTable
                rows={displayRows}
                highlightTeamId={isMyLeague ? me.id : null}
                onSelectTeam={onSelectTeam}
                leagueId={selectedLeagueObj.id}
                getZoneColor={(rank) => {
                  const q = getLeagueQuota(g, selectedLeagueObj);
                  if (rank <= q.ucl) return CUP_META.UCL.color;
                  if (rank <= q.ucl + q.uel) return CUP_META.UEL.color;
                  if (rank <= q.ucl + q.uel + q.uecl) return CUP_META.UECL.color;
                  if (rank > displayRows.length - selectedLeagueObj.rel) return C.warn;
                  return undefined;
                }}
              />
            )}

            {leagueSub === 'gol' && (
              displayScorers.length === 0 ? <Text style={s.dim}>{trText(lang, 'dbNoPlayersYet')}</Text> :
              displayScorers.map((p, idx) => (
                <View key={p.id} style={s.row}>
                  <Text style={[s.cellN, { color: idx < 3 ? C.accent : C.dim, fontWeight: '700' }]}>{idx + 1}</Text>
                  <Text style={[s.cellName, s.text]} numberOfLines={1}>{p.name} <Text style={s.dim}>({p.teamName})</Text></Text>
                  <Text style={[s.cell, { color: C.accent, fontWeight: '800' }]}>{p.goals}</Text>
                </View>
              ))
            )}

            {leagueSub === 'asist' && (
              displayAssisters.length === 0 ? <Text style={s.dim}>{trText(lang, 'dbNoPlayersYet')}</Text> :
              displayAssisters.map((p, idx) => (
                <View key={p.id} style={s.row}>
                  <Text style={[s.cellN, { color: idx < 3 ? C.good : C.dim, fontWeight: '700' }]}>{idx + 1}</Text>
                  <Text style={[s.cellName, s.text]} numberOfLines={1}>{p.name} <Text style={s.dim}>({p.teamName})</Text></Text>
                  <Text style={[s.cell, { color: C.good, fontWeight: '800' }]}>{p.assists}</Text>
                </View>
              ))
            )}
          </View>
        </View>
      )}

      {section === 'avrupa_kupalari' && (
        <View>
          <View style={[s.chipWrap, { marginBottom: 10 }]}>
            {(['UCL', 'UEL', 'UECL'] as CupType[]).map((ct) => (
              <Chip
                key={ct}
                label={`${tCupShort(lang, ct)} • ${tCupName(lang, ct)}`}
                on={euroSub !== 'katsayi' && selectedEuroCup === ct}
                onPress={() => {
                  setSelectedEuroCup(ct);
                  if (euroSub === 'katsayi') setEuroSub('tablo');
                }}
              />
            ))}
            <Chip
              label={trText(lang, 'secCoeff')}
              on={euroSub === 'katsayi'}
              onPress={() => setEuroSub('katsayi')}
            />
          </View>

          {euroSub !== 'katsayi' && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
              <View style={s.chipWrap}>
                <Chip label={trText(lang, 'secTable')} on={euroSub === 'tablo'} onPress={() => setEuroSub('tablo')} />
                <Chip label={trText(lang, 'secCup')} on={euroSub === 'fikstur'} onPress={() => setEuroSub('fikstur')} />
                <Chip label={trText(lang, 'secGoals')} on={euroSub === 'gol'} onPress={() => setEuroSub('gol')} />
                <Chip label={trText(lang, 'secAssists')} on={euroSub === 'asist'} onPress={() => setEuroSub('asist')} />
              </View>
            </ScrollView>
          )}

          <View style={[s.card, { marginHorizontal: 0, borderColor: euroSub === 'katsayi' ? C.accent : CUP_META[selectedEuroCup].color }]}>
            {euroSub !== 'katsayi' && (
              <Text style={[s.title, { fontSize: 16, color: CUP_META[selectedEuroCup].color, marginBottom: 8 }]}>
                {tCupName(lang, selectedEuroCup)} ({tCupShort(lang, selectedEuroCup)}) • {activeEuroCupData.rows.length} {trText(lang, 'dbTeamsWord')}
              </Text>
            )}

            {euroSub === 'tablo' && (
              <StandingsTable
                rows={activeEuroCupData.rows}
                highlightTeamId={g.euro && g.euro.cup === selectedEuroCup ? me.id : null}
                onSelectTeam={onSelectTeam}
                ptsColor={CUP_META[selectedEuroCup].color}
                getZoneColor={(rank) => (rank <= 8 ? CUP_META[selectedEuroCup].color : rank <= 24 ? C.sec : undefined)}
              />
            )}

            {euroSub === 'fikstur' && (
              activeEuroCupData.fixtures.length === 0 ? <Text style={s.dim}>-</Text> :
              activeEuroCupData.fixtures.map((fx) => {
                const played = fx.hg !== undefined && fx.ag !== undefined;
                return (
                  <View key={fx.id} style={[s.row, { paddingVertical: 7 }]}>
                    <Text style={[s.dim, { width: 58, fontSize: 11, fontWeight: '700', color: CUP_META[selectedEuroCup].color }]}>{fx.stage}</Text>
                    <Pressable disabled={!fx.homeId || !onSelectTeam} onPress={() => fx.homeId && onSelectTeam(fx.homeId)} style={{ flex: 1 }}><Text style={[s.cellName, s.text, { fontSize: 13 }]} numberOfLines={1}>{fx.homeName}</Text></Pressable>
                    <Text style={{ minWidth: 46, textAlign: 'center', fontWeight: '800', fontSize: 13, color: played ? C.good : C.dim }}>
                      {played ? `${fx.hg}-${fx.ag}` : 'vs'}
                    </Text>
                    <Pressable disabled={!fx.awayId || !onSelectTeam} onPress={() => fx.awayId && onSelectTeam(fx.awayId)} style={{ flex: 1 }}><Text style={[s.cellName, s.text, { fontSize: 13, textAlign: 'right' }]} numberOfLines={1}>{fx.awayName}</Text></Pressable>
                  </View>
                );
              })
            )}

            {euroSub === 'gol' && (
              activeEuroCupData.scorers.length === 0 ? <Text style={s.dim}>{trText(lang, 'dbNoPlayersYet')}</Text> :
              activeEuroCupData.scorers.map((p, idx) => (
                <View key={p.id} style={s.row}>
                  <Text style={[s.cellN, { color: idx < 3 ? CUP_META[selectedEuroCup].color : C.dim, fontWeight: '700' }]}>{idx + 1}</Text>
                  <Text style={[s.cellName, s.text]} numberOfLines={1}>{p.name} <Text style={s.dim}>({p.teamName})</Text></Text>
                  <Text style={[s.cell, { color: CUP_META[selectedEuroCup].color, fontWeight: '800' }]}>{p.goals}</Text>
                </View>
              ))
            )}

            {euroSub === 'asist' && (
              activeEuroCupData.assisters.length === 0 ? <Text style={s.dim}>{trText(lang, 'dbNoPlayersYet')}</Text> :
              activeEuroCupData.assisters.map((p, idx) => (
                <View key={p.id} style={s.row}>
                  <Text style={[s.cellN, { color: idx < 3 ? C.good : C.dim, fontWeight: '700' }]}>{idx + 1}</Text>
                  <Text style={[s.cellName, s.text]} numberOfLines={1}>{p.name} <Text style={s.dim}>({p.teamName})</Text></Text>
                  <Text style={[s.cell, { color: C.good, fontWeight: '800' }]}>{p.assists}</Text>
                </View>
              ))
            )}

            {euroSub === 'katsayi' && (
              <>
                <Text style={[s.title, { fontSize: 16, color: C.accent, marginBottom: 4 }]}>
                  {trText(lang, 'secCoeff')} • {tCupShort(lang, 'UCL')} + {tCupShort(lang, 'UEL')} + {tCupShort(lang, 'UECL')}
                </Text>
                <Text style={[s.dim, { fontSize: 11, marginBottom: 8 }]}>
                  {tCupName(lang, 'UCL')} • {tCupName(lang, 'UEL')} • {tCupName(lang, 'UECL')}
                </Text>
                {euroCoeffRanking.map((lg, idx) => {
                  const q = getLeagueQuota(g, lg);
                  const ptsVal = combinedCountryPts[lg.id] ?? 0;
                  return (
                    <View key={lg.id} style={[s.row, lg.id === myLeague.id && { backgroundColor: C.bg }]}>
                      <Text style={[s.cellN, s.dim]}>{idx + 1}</Text>
                      <Text style={[s.cellName, s.text]}>{(COUNTRY_FLAGS[lg.country] || '')} {tCountryName(lang, lg.country)}</Text>
                      <Text style={[s.cell, { width: 52, color: C.good, fontWeight: '700' }]}>{fmtPts(ptsVal)}</Text>
                      <Text style={[s.cell, { width: 66, color: C.text }]}>{q.ucl}/{q.uel}/{q.uecl}</Text>
                    </View>
                  );
                })}
              </>
            )}
          </View>
        </View>
      )}

      {section === 'dunya' && renderTournamentPanel('WC')}

      {section === 'avrupa' && renderTournamentPanel('EURO')}

      {section === 'milli_oyuncular' && (
        <View>
          <Text style={[s.title, { fontSize: 16, marginBottom: 8 }]}>{trText(lang, 'dbCallupsTitle')}</Text>
          {cycle.callupReports.length === 0 ? (
            <View style={[s.card, { marginHorizontal: 0 }]}>
              <Text style={s.dim}>{trText(lang, 'dbNoCallups')}</Text>
            </View>
          ) : (
            cycle.callupReports.slice(0, 35).map((rep) => {
              const natLabel = tCountryName(lang, rep.nationKey);
              const oppLabel = rep.opponentKey ? tCountryName(lang, rep.opponentKey) : '';
              return (
                <View key={rep.id} style={[s.card, { marginHorizontal: 0, marginBottom: 8 }]}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text style={[s.text, { fontWeight: '800' }]}>
                      {tPos(lang, rep.pos)} {rep.playerName}
                    </Text>
                    <Text style={[s.dim, { fontSize: 11 }]}>S{rep.season} • {trText(lang, 'fixWeekShort')}{rep.week + 1}</Text>
                  </View>
                  <Text style={[s.text, { fontSize: 13, fontWeight: '700', color: C.accent, marginTop: 4 }]}>
                    {(rep.nationFlag || '')} {natLabel}
                    {oppLabel ? <>{'  vs  '}{(rep.opponentFlag || '')} {oppLabel}</> : ''}
                    {rep.scoreLine ? ` (${rep.scoreLine})` : ''}
                  </Text>
                  <Text style={[s.dim, { fontSize: 12, marginTop: 2 }]}>{rep.eventLabel}</Text>
                  <Text style={{ color: C.good, fontWeight: '700', fontSize: 13, marginTop: 4 }}>
                    {rep.minutes}' • {rep.goals} {trText(lang, 'statGoals')} • {rep.assists} {trText(lang, 'statAssists')}
                  </Text>
                </View>
              );
            })
          )}
        </View>
      )}
    </View>
  );
}

function generateFixtures(teamIds: string[]): Match[] {
  const ids = [...teamIds];
  if (ids.length % 2) ids.push('BYE');
  const n = ids.length;
  const rounds: [string, string][][] = [];
  const arr = [...ids];
  for (let r = 0; r < n - 1; r++) {
    const round: [string, string][] = [];
    for (let i = 0; i < n / 2; i++) {
      const a = arr[i], b = arr[n - 1 - i];
      if (a === 'BYE' || b === 'BYE') continue;
      round.push(r % 2 ? [b, a] : [a, b]);
    }
    rounds.push(round);
    arr.splice(1, 0, arr.pop()!);
  }
  const second = rounds.map((rd) => rd.map(([h, a]) => [a, h] as [string, string]));
  const all = [...rounds, ...second];
  return all.flatMap((rd, w) => rd.map(([home, away]) => ({ week: w, home, away })));
}

function buildTable(teams: Team[], matches: Match[]): Row[] {
  const map = new Map<string, Row>();
  teams.forEach((tm) =>
    map.set(tm.id, { teamId: tm.id, name: tm.name, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, gd: 0, pts: 0 })
  );
  for (const m of matches) {
    if (m.hg === undefined || m.ag === undefined) continue;
    const h = map.get(m.home), a = map.get(m.away);
    if (!h || !a) continue;
    h.p++; a.p++;
    h.gf += m.hg; h.ga += m.ag; a.gf += m.ag; a.ga += m.hg;
    if (m.hg > m.ag) { h.w++; a.l++; h.pts += 3; }
    else if (m.hg < m.ag) { a.w++; h.l++; a.pts += 3; }
    else { h.d++; a.d++; h.pts++; a.pts++; }
  }
  const rows = [...map.values()];
  rows.forEach((r) => (r.gd = r.gf - r.ga));
  return rows.sort((x, y) => y.pts - x.pts || y.gd - x.gd || y.gf - x.gf || x.name.localeCompare(y.name));
}

const expectedRank = (teams: Team[], id: string) =>
  [...teams].sort((a, b) => b.rating - a.rating).findIndex((x) => x.id === id) + 1;

type TransferWindowInfo = {
  open: boolean;
  kind: 'summer' | 'winter' | 'closed';
  label: string;
  detail: string;
};

function getTransferWindow(g: Game, totalWeeks: number, lang: LangCode = 'tr'): TransferWindowInfo {
  const half = Math.floor(totalWeeks / 2);
  const bw = g.breakWeeks ?? 0;

  if (g.phase === 'summer' && bw > 0) {
    return {
      open: true,
      kind: 'summer',
      label: trText(lang, 'trSummerPre', { bw }),
      detail: trText(lang, 'trSummerPreDesc', { bw }),
    };
  }
  if (g.week < 2) {
    return {
      open: true,
      kind: 'summer',
      label: trText(lang, 'trSummerRem', { rem: 2 - g.week }),
      detail: trText(lang, 'trSummerRemDesc'),
    };
  }
  if (g.phase === 'winter' && bw > 0) {
    return {
      open: true,
      kind: 'winter',
      label: trText(lang, 'trWinterMid'),
      detail: trText(lang, 'trWinterMidDesc', { w: half + 1 }),
    };
  }
  if (g.week === half - 1) {
    return {
      open: true,
      kind: 'winter',
      label: trText(lang, 'trWinterStart'),
      detail: trText(lang, 'trWinterStartDesc', { w: half }),
    };
  }
  if (g.week === half) {
    return {
      open: true,
      kind: 'winter',
      label: trText(lang, 'trWinterLast'),
      detail: trText(lang, 'trWinterLastDesc', { w: half + 1 }),
    };
  }
  return {
    open: false,
    kind: 'closed',
    label: trText(lang, 'trClosed'),
    detail:
      g.week < half - 1
        ? trText(lang, 'trClosedWinter', { w: half })
        : trText(lang, 'trClosedSummer'),
  };
}

function currentWindowKey(g: Game, totalWeeks: number): string {
  const tw = getTransferWindow(g, totalWeeks, 'tr');
  if (tw.kind === 'summer') return `s${g.season}-summer`;
  if (tw.kind === 'winter') return `s${g.season}-winter`;
  const half = Math.floor(totalWeeks / 2);
  return g.week < half ? `s${g.season}-pre-winter` : `s${g.season}-post-winter`;
}

const EMPTY_ACADEMY: AcademyState = { level: 1, youth: [], trainedWeek: -1, pendingAge20: [] };
const EMPTY_PROFILE: ManagerProfile = { rep: 50, played: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, trophies: [], clubs: [] };
const EMPTY: Game = {
  leagueId: null, teamId: null, teams: [], worldTeams: [], worldLeagues: {}, retiredRegens: [], matches: [], pool: [],
  euro: null, cup: null, academy: EMPTY_ACADEMY, intlCycle: undefined,
  profile: EMPTY_PROFILE, offers: [], futureTransfers: [], jobOffers: [],
  countryPoints: emptyCountryPoints(),
  seasonCoeffHistory: {},
  leagueQuotas: season1LeagueQuotas(),
  week: 0, season: 1, clubSaleList: [], clubLoanList: [], freeAgents: [],
  coachMarket: [],
  news: [], history: [], trust: 60, over: false, overReason: undefined,
  phase: 'season', breakWeeks: 0,
  usedBoardRequestsWindow: '',
  usedBoardRequests: {},
};

function hydratePlayer(p: any): Player {
  const pos: Pos = POS.includes(p?.pos) ? p.pos : 'MO';
  const rating = p?.rating ?? 65;
  const age = p?.age ?? 22;
  const cands = SEC_POS_MAP[pos] || [];
  const seedKey = String(p?.id || p?.name || 'p');
  const seed = hashStr(seedKey);
  const pos2: Pos | null = p?.pos2 !== undefined
    ? (p.pos2 && POS.includes(p.pos2) ? p.pos2 : null)
    : cands.length && seed % 10 < 6
      ? cands[hashStr(`${p?.id}-s`) % cands.length]
      : null;

  const fallbackPhys = generatePhysicals(pos, seedKey);
  const height: number = typeof p?.height === 'number' && p.height > 140 ? p.height : fallbackPhys.height;
  const weight: number = typeof p?.weight === 'number' && p.weight > 45 ? p.weight : fallbackPhys.weight;
  const foot: Foot = p?.foot === 'Sağ' || p?.foot === 'Sol' || p?.foot === 'Çift' ? p.foot : fallbackPhys.foot;
  const nationKey: string = typeof p?.nationKey === 'string' && p.nationKey.trim().length > 0
    ? p.nationKey.trim()
    : defaultNationForSeed(seedKey);

  return {
    ...p,
    pos, pos2, height, weight, foot, nationKey,
    pot: p?.pot ?? (age <= 22 ? clamp(rating + rnd(3, 10), rating, 92) : undefined),
    devProgress: p?.devProgress ?? rnd(5, 35),
    forSale: !!p?.forSale,
    forLoan: !!p?.forLoan,
    loanStatus: p?.loanStatus ?? 'none',
    loanClub: p?.loanClub,
    loanWeeks: p?.loanWeeks,
    loanWageShare: p?.loanWageShare,
    loanFee: p?.loanFee,
    buyOptionFee: typeof p?.buyOptionFee === 'number' ? p.buyOptionFee : undefined,
    goals: p?.goals ?? 0, assists: p?.assists ?? 0, apps: p?.apps ?? 0,
    euGoals: p?.euGoals ?? 0, euAssists: p?.euAssists ?? 0, euApps: p?.euApps ?? 0,
    cupGoals: p?.cupGoals ?? 0, cupAssists: p?.cupAssists ?? 0, cupApps: p?.cupApps ?? 0,
    cGoals: p?.cGoals ?? (p?.goals ?? 0), cAssists: p?.cAssists ?? (p?.assists ?? 0), cApps: p?.cApps ?? (p?.apps ?? 0),
    intlApps: p?.intlApps ?? 0, intlGoals: p?.intlGoals ?? 0, intlAssists: p?.intlAssists ?? 0, intlMins: p?.intlMins ?? 0,
    wage: p?.wage ?? wageOf(rating),
    contract: p?.contract ?? rnd(1, 3),
    yellows: p?.yellows ?? 0, reds: p?.reds ?? 0, susp: p?.susp ?? 0,
  };
}

function hydrateSetPieces(raw: any, players: Player[]): SetPieceAssignments {
  const base = defaultSetPiecesForSquad(players);
  if (!raw || typeof raw !== 'object') return base;
  return {
    captain: Array.isArray(raw.captain) ? raw.captain.slice(0, 3) : base.captain,
    penalty: Array.isArray(raw.penalty) ? raw.penalty.slice(0, 5) : base.penalty,
    rightCorner: Array.isArray(raw.rightCorner) ? raw.rightCorner.slice(0, 3) : base.rightCorner,
    leftCorner: Array.isArray(raw.leftCorner) ? raw.leftCorner.slice(0, 3) : base.leftCorner,
    shortFreeKick: Array.isArray(raw.shortFreeKick) ? raw.shortFreeKick.slice(0, 3) : base.shortFreeKick,
    longFreeKick: Array.isArray(raw.longFreeKick) ? raw.longFreeKick.slice(0, 3) : base.longFreeKick,
  };
}

function hydrateClubListed(arr: any[]): ClubListedPlayer[] {
  if (!Array.isArray(arr)) return [];
  return arr
    .filter((item) => item && item.player)
    .map((item) => {
      const pl = hydratePlayer(item.player);
      const opt = typeof item.buyOptionFee === 'number' ? item.buyOptionFee : pl.buyOptionFee;
      return {
        player: { ...pl, buyOptionFee: opt },
        clubId: String(item.clubId || ''),
        clubName: String(item.clubName || 'Club'),
        leagueName: String(item.leagueName || 'League'),
        fee: typeof item.fee === 'number' ? item.fee : valueOf(pl.rating || 65, pl.age || 22),
        loanWeeks: typeof item.loanWeeks === 'number' ? item.loanWeeks : 16,
        buyOptionFee: opt,
      };
    });
}

function hydrateTeamItem(tm: any): Team {
  const players = Array.isArray(tm.players) ? tm.players.map(hydratePlayer) : [];
  return {
    ...tm,
    players,
    setPieces: hydrateSetPieces(tm.setPieces, players),
    boardGoal: typeof tm.boardGoal === 'string' ? tm.boardGoal : 'Lig hedefi ve istikrar',
    staff: tm.staff || defaultStaffForRating(tm.rating || 70),
    trainingFocus: tm.trainingFocus || 'Dengeli',
    trainingFacilityLevel: typeof tm.trainingFacilityLevel === 'number' ? tm.trainingFacilityLevel : 1,
    stadiumLevel: typeof tm.stadiumLevel === 'number' ? tm.stadiumLevel : 1,
  };
}

function hydrateGame(raw: any): Game {
  const teams: Team[] = Array.isArray(raw?.teams) ? raw.teams.map(hydrateTeamItem) : [];
  const worldTeams: Team[] = Array.isArray(raw?.worldTeams) && raw.worldTeams.length
    ? raw.worldTeams.map(hydrateTeamItem)
    : teams;

  const mergedQuotas = { ...defaultLeagueQuotas(), ...(raw?.leagueQuotas || {}) };
  const mergedPoints = { ...emptyCountryPoints(), ...(raw?.countryPoints || {}) };
  const mergedCoeffHistory: Record<number, Record<string, number>> =
    raw?.seasonCoeffHistory && typeof raw.seasonCoeffHistory === 'object' ? raw.seasonCoeffHistory : {};

  const saleList = Array.isArray(raw?.clubSaleList)
    ? hydrateClubListed(raw.clubSaleList)
    : genClubSaleList(worldTeams, raw?.teamId || '');
  const loanList = Array.isArray(raw?.clubLoanList)
    ? hydrateClubListed(raw.clubLoanList)
    : genClubLoanList(worldTeams, raw?.teamId || '');

  const worldLeagues =
    raw?.worldLeagues && typeof raw.worldLeagues === 'object' && Object.keys(raw.worldLeagues).length > 0
      ? raw.worldLeagues
      : raw?.leagueId
        ? createInitialWorldLeagues(worldTeams, raw.leagueId)
        : {};

  const merged: Game = {
    ...EMPTY,
    ...raw,
    teams,
    worldTeams,
    worldLeagues,
    retiredRegens: Array.isArray(raw?.retiredRegens) ? raw.retiredRegens : [],
    countryPoints: mergedPoints,
    seasonCoeffHistory: mergedCoeffHistory,
    leagueQuotas: mergedQuotas,
    clubSaleList: saleList,
    clubLoanList: loanList,
    freeAgents: Array.isArray(raw?.freeAgents) && raw.freeAgents.length ? raw.freeAgents.map(hydratePlayer) : genFreeAgents(),
    coachMarket: Array.isArray(raw?.coachMarket) && raw.coachMarket.length ? raw.coachMarket : genCoachMarket(),
    intlCycle: hydrateIntlCycle(raw?.intlCycle, raw?.season || 1),
    academy: raw?.academy
      ? {
          ...EMPTY_ACADEMY,
          ...raw.academy,
          youth: Array.isArray(raw.academy.youth) ? raw.academy.youth.map(hydratePlayer) : [],
          pendingAge20: Array.isArray(raw.academy.pendingAge20) ? raw.academy.pendingAge20.map(hydratePlayer) : [],
        }
      : EMPTY_ACADEMY,
    offers: Array.isArray(raw?.offers) ? raw.offers.map((o: any) => ({ ...o, intent: o.intent === 'loan' ? 'loan' : 'buy' })) : [],
    futureTransfers: Array.isArray(raw?.futureTransfers)
      ? raw.futureTransfers.map((ft: any) => ({ ...ft, player: hydratePlayer(ft.player) }))
      : [],
    jobOffers: Array.isArray(raw?.jobOffers)
      ? raw.jobOffers.map((j: any) => ({ ...j, minStars: typeof j.minStars === 'number' ? j.minStars : 2 }))
      : [],
    phase: raw?.phase || 'season',
    breakWeeks: raw?.breakWeeks ?? 0,
    usedBoardRequestsWindow: typeof raw?.usedBoardRequestsWindow === 'string' ? raw.usedBoardRequestsWindow : '',
    usedBoardRequests: raw?.usedBoardRequests && typeof raw?.usedBoardRequests === 'object' ? raw.usedBoardRequests : {},
  };

  if (raw?.profile) {
    merged.profile = { ...EMPTY_PROFILE, ...raw.profile };
  } else {
    const me = merged.teams.find((x) => x.id === merged.teamId);
    merged.profile = {
      ...EMPTY_PROFILE,
      rep: me ? clamp(me.rating - 22, 35, 68) : 50,
      clubs: me ? [me.name] : [],
    };
  }
  return merged;
}

// Aynı kulübün birden fazla kopyası olabilir (ör. dünya takımı + Avrupa rakibi + kupa rakibi). Pazar/transfer
// listelerinde oyuncular iki kez görünmesin diye kulüp adına göre ilk kopya tutulur.
function uniqTeamsByName(list: Team[]): Team[] {
  const ids = new Set<string>();
  const names = new Set<string>();
  const out: Team[] = [];
  for (const t of list) {
    if (!t || ids.has(t.id) || names.has(t.name)) continue;
    ids.add(t.id);
    names.add(t.name);
    out.push(t);
  }
  return out;
}

// Lig fikstürü penceresi: merkez hafta ve bir önceki / bir sonraki hafta (sezon sınırları içinde).
function leagueFixtureWeeks(center: number, totalWeeks: number): number[] {
  const max = Math.max(0, totalWeeks - 1);
  const out: number[] = [];
  for (let w = center - 1; w <= center + 1; w++) {
    if (w >= 0 && w <= max) out.push(w);
  }
  return out;
}

// Kayıt küçültme: oyuncuda varsayılan (0 / false / 'none') değerler kaydedilmez; yüklerken hydratePlayer bunları geri koyar.
function compactPlayerForSave(p: Player): any {
  const o: any = { ...p };
  const zeroKeys = ['goals', 'assists', 'apps', 'euGoals', 'euAssists', 'euApps', 'cupGoals', 'cupAssists', 'cupApps',
    'intlApps', 'intlGoals', 'intlAssists', 'intlMins', 'yellows', 'reds', 'susp'];
  for (const k of zeroKeys) if (o[k] === 0) delete o[k];
  // cGoals/cAssists/cApps yüklenirken yoksa goals/assists/apps değerinden türetilir; yalnızca eşitse atlanabilir.
  if (o.cGoals === (p.goals ?? 0)) delete o.cGoals;
  if (o.cAssists === (p.assists ?? 0)) delete o.cAssists;
  if (o.cApps === (p.apps ?? 0)) delete o.cApps;
  if (o.forSale === false) delete o.forSale;
  if (o.forLoan === false) delete o.forLoan;
  if (o.loanStatus === 'none') delete o.loanStatus;
  return o;
}

function slimGame(g: Game): Game {
  const strip = (m: Match) =>
    m.events && m.week < g.week - 1
      ? {
          ...m,
          events: m.events
            .filter((e) => e.kind === 'goal' || e.kind === 'yellow' || e.kind === 'red')
            .map((e) => ({ minute: e.minute, team: e.team, player: e.player, pid: e.pid, kind: e.kind, detail: e.detail })),
        }
      : m;
  const compactTeam = (t: Team) => ({ ...t, players: (t.players || []).map(compactPlayerForSave) });
  return {
    ...g,
    savedAt: Date.now(),
    teams: g.teams.map(compactTeam),
    worldTeams: (g.worldTeams || []).map(compactTeam),
    matches: g.matches.map(strip),
    euro: g.euro
      ? { ...g.euro, leagueMatches: g.euro.leagueMatches.map(strip), knockout: g.euro.knockout.map(strip) }
      : null,
    cup: g.cup ? { ...g.cup, matches: g.cup.matches.map(strip) } : null,
  } as any;
}

// ---------- KAYIT SIKIŞTIRMA (LZW, bağımlılıksız; arayüzü dondurmamak için dilimler halinde çalışır) ----------
const LZW_LIMIT = 1 << 20;
const LZW_B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const lzwTick = () => new Promise<void>((resolve) => setTimeout(() => resolve(), 0));

function lzwWidth(k: number): number {
  const need = Math.min(256 + k - 1, LZW_LIMIT);
  let w = 9;
  while ((1 << w) < need) w++;
  return w;
}

function lzwUtf8Encode(str: string): Uint8Array {
  const out = new Uint8Array(str.length * 3);
  let n = 0;
  for (let i = 0; i < str.length; i++) {
    let c = str.charCodeAt(i);
    if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) {
      const d = str.charCodeAt(i + 1);
      if (d >= 0xdc00 && d <= 0xdfff) { c = 0x10000 + ((c - 0xd800) << 10) + (d - 0xdc00); i++; }
    }
    if (c < 0x80) out[n++] = c;
    else if (c < 0x800) { out[n++] = 0xc0 | (c >> 6); out[n++] = 0x80 | (c & 63); }
    else if (c < 0x10000) { out[n++] = 0xe0 | (c >> 12); out[n++] = 0x80 | ((c >> 6) & 63); out[n++] = 0x80 | (c & 63); }
    else { out[n++] = 0xf0 | (c >> 18); out[n++] = 0x80 | ((c >> 12) & 63); out[n++] = 0x80 | ((c >> 6) & 63); out[n++] = 0x80 | (c & 63); }
  }
  return out.subarray(0, n);
}

function lzwUtf8Decode(bytes: Uint8Array): string[] {
  const parts: string[] = [];
  let buf: number[] = [];
  let i = 0;
  const n = bytes.length;
  while (i < n) {
    const b = bytes[i];
    let c: number;
    if (b < 0x80) { c = b; i += 1; }
    else if (b < 0xe0) { c = ((b & 31) << 6) | (bytes[i + 1] & 63); i += 2; }
    else if (b < 0xf0) { c = ((b & 15) << 12) | ((bytes[i + 1] & 63) << 6) | (bytes[i + 2] & 63); i += 3; }
    else { c = ((b & 7) << 18) | ((bytes[i + 1] & 63) << 12) | ((bytes[i + 2] & 63) << 6) | (bytes[i + 3] & 63); i += 4; }
    if (c >= 0x10000) { c -= 0x10000; buf.push(0xd800 + (c >> 10), 0xdc00 + (c & 1023)); }
    else buf.push(c);
    if (buf.length >= 8000) { parts.push(String.fromCharCode.apply(null, buf as any)); buf = []; }
  }
  if (buf.length) parts.push(String.fromCharCode.apply(null, buf as any));
  return parts;
}

async function lzwCompress(str: string): Promise<string> {
  const bytes = lzwUtf8Encode(str);
  const n = bytes.length;
  if (n === 0) return '';
  const dict = new Map<number, number>();
  let next = 256;
  let k = 0;
  let acc = 0, accBits = 0;
  const out: string[] = [];
  let chunk = '';
  const emit = (code: number) => {
    k++;
    const w = lzwWidth(k);
    acc = (acc << w) | code;
    accBits += w;
    while (accBits >= 6) {
      accBits -= 6;
      chunk += LZW_B64[(acc >> accBits) & 63];
      acc &= (1 << accBits) - 1;
    }
    if (chunk.length >= 60000) { out.push(chunk); chunk = ''; }
  };
  let w = bytes[0];
  for (let i = 1; i < n; i++) {
    const c = bytes[i];
    const key = w * 256 + c;
    const v = dict.get(key);
    if (v !== undefined) {
      w = v;
    } else {
      emit(w);
      if (next < LZW_LIMIT) { dict.set(key, next); next++; }
      w = c;
    }
    if ((i & 32767) === 0) await lzwTick();
  }
  emit(w);
  if (accBits > 0) chunk += LZW_B64[(acc << (6 - accBits)) & 63];
  out.push(chunk);
  return out.join('');
}

async function lzwDecompress(data: string): Promise<string> {
  const n = data.length;
  if (n === 0) return '';
  const rev: Record<string, number> = {};
  for (let i = 0; i < 64; i++) rev[LZW_B64[i]] = i;
  const totalBits = n * 6;
  let pos = 0;           // sonraki okunacak karakter
  let acc = 0, accBits = 0, consumed = 0;
  const readCode = (w: number): number => {
    while (accBits < w) { acc = (acc << 6) | rev[data[pos++]]; accBits += 6; }
    accBits -= w;
    const code = (acc >> accBits) & ((1 << w) - 1);
    acc &= (1 << accBits) - 1;
    consumed += w;
    return code;
  };
  const prefix = new Int32Array(LZW_LIMIT);
  const suffix = new Uint8Array(LZW_LIMIT);
  let next = 256;
  let out = new Uint8Array(Math.max(1024, n * 6));
  let outLen = 0;
  const ensure = (extra: number) => {
    if (outLen + extra > out.length) {
      const bigger = new Uint8Array(Math.max(out.length * 2, outLen + extra));
      bigger.set(out.subarray(0, outLen));
      out = bigger;
    }
  };
  const tmp = new Uint8Array(LZW_LIMIT + 8);
  // bir kodun baytlarını (ters sırada zincirden) out'a yazar; ilk baytı döndürür
  const writeCode = (code: number): number => {
    let len = 0;
    let c = code;
    while (c >= 256) { tmp[len++] = suffix[c]; c = prefix[c]; }
    tmp[len++] = c;
    ensure(len);
    for (let j = len - 1; j >= 0; j--) out[outLen++] = tmp[j];
    return c; // ilk bayt
  };
  let k = 1;
  let prev = readCode(lzwWidth(k));
  outLen = 0;
  ensure(1);
  out[outLen++] = prev;
  let prevFirst = prev;
  let iter = 0;
  for (;;) {
    k++;
    const w = lzwWidth(k);
    if (totalBits - consumed < w) break;
    const code = readCode(w);
    let first: number;
    if (code < next) {
      first = writeCode(code);
    } else {
      // KwKwK durumu: önceki dizi + önceki dizinin ilk baytı
      first = writeCode(prev);
      ensure(1);
      out[outLen++] = prevFirst;
    }
    if (next < LZW_LIMIT) { prefix[next] = prev; suffix[next] = first; next++; }
    prev = code;
    prevFirst = first;
    if ((++iter & 16383) === 0) await lzwTick();
  }
  return lzwUtf8Decode(out.subarray(0, outLen)).join('');
}

// ---------- KAYIT SLOTU DEPOLAMA (sıkıştırılmış + parçalı) ----------
// Android AsyncStorage tek kayıtta ~2 MB ve toplamda ~6 MB sınırına sahiptir. Drive kadroları kayıt boyutunu
// büyüttüğü için kayıt önce sıkıştırılır (LZW), sonra ~350 KB'lık parçalara bölünür. Slot menüsü için ayrıca
// küçük bir özet anahtarı tutulur. Sıkıştırma başarısız olursa kayıt sıkıştırmasız (yine parçalı) yazılır.
const SLOT_CHUNK_SIZE = 350000;
let SLOT_WRITE_QUEUE: Promise<any> = Promise.resolve();

function slotChunkKeys(key: string, meta: string | null): string[] {
  if (!meta || !meta.startsWith('CHUNKED|')) return [];
  const parts = meta.split('|');
  const n = parseInt(parts[1], 10) || 0;
  const ver = parts[2] || '';
  const keys: string[] = [];
  for (let i = 0; i < n; i++) keys.push(`${key}-c${ver}-${i}`);
  return keys;
}

async function slotWriteInner(slot: number, json: string, summary: SlotSummary | null): Promise<void> {
  const key = SLOT_KEYS[slot];
  let oldMeta: string | null = null;
  try {
    const cur = await AsyncStorage.getItem(key);
    if (cur && cur.startsWith('CHUNKED|')) oldMeta = cur;
  } catch (e) {}
  let payload = json;
  let flag = '';
  try {
    const z = await lzwCompress(json);
    const back = await lzwDecompress(z);
    if (back === json) { payload = z; flag = '|Z'; } // yalnızca geri açılınca birebir aynıysa sıkıştırılmış yazılır
  } catch (e) {}
  const ver = Date.now().toString(36);
  const n = Math.max(1, Math.ceil(payload.length / SLOT_CHUNK_SIZE));
  const pairs: [string, string][] = [];
  for (let i = 0; i < n; i++) pairs.push([`${key}-c${ver}-${i}`, payload.slice(i * SLOT_CHUNK_SIZE, (i + 1) * SLOT_CHUNK_SIZE)]);
  try {
    await AsyncStorage.multiSet(pairs);
    await AsyncStorage.setItem(key, `CHUNKED|${n}|${ver}${flag}`);
  } catch (e) {
    try { await AsyncStorage.multiRemove(pairs.map((x) => x[0])); } catch (e2) {}
    throw e;
  }
  if (summary) {
    try { await AsyncStorage.setItem(`${key}-sum`, JSON.stringify(summary)); } catch (e) {}
  }
  const oldKeys = slotChunkKeys(key, oldMeta);
  if (oldKeys.length) {
    try { await AsyncStorage.multiRemove(oldKeys); } catch (e) {}
  }
}

// Yazmalar sırayla çalıştırılır. Aynı slot için bekleyen bir yazma varsa yenisi onun yerine geçer
// (kullanıcı hızlı işlem yaparken art arda sıkıştırma yığılmasın).
const SLOT_PENDING: Record<number, { json: string; summary: SlotSummary | null; waiters: [() => void, (e: any) => void][] } | undefined> = {};
const SLOT_BUSY: Record<number, number> = {};

function slotIsBusy(slot: number): boolean {
  return (SLOT_BUSY[slot] || 0) > 0 || !!SLOT_PENDING[slot];
}

function slotWrite(slot: number, json: string, summary: SlotSummary | null): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    const existing = SLOT_PENDING[slot];
    if (existing) {
      existing.json = json;
      existing.summary = summary;
      existing.waiters.push([resolve, reject]);
      return;
    }
    const entry = { json, summary, waiters: [[resolve, reject]] as [() => void, (e: any) => void][] };
    SLOT_PENDING[slot] = entry;
    SLOT_WRITE_QUEUE = SLOT_WRITE_QUEUE.then(async () => {
      SLOT_PENDING[slot] = undefined;
      SLOT_BUSY[slot] = (SLOT_BUSY[slot] || 0) + 1;
      try {
        await slotWriteInner(slot, entry.json, entry.summary);
        entry.waiters.forEach((w) => w[0]());
      } catch (e) {
        entry.waiters.forEach((w) => w[1](e));
      } finally {
        SLOT_BUSY[slot] = Math.max(0, (SLOT_BUSY[slot] || 1) - 1);
      }
    });
  });
}

async function slotRead(slot: number): Promise<string | null> {
  const key = SLOT_KEYS[slot];
  const meta = await AsyncStorage.getItem(key);
  if (!meta) return null;
  if (!meta.startsWith('CHUNKED|')) return meta; // eski (tek parça) kayıt formatı
  const keys = slotChunkKeys(key, meta);
  const got = await AsyncStorage.multiGet(keys);
  let data = '';
  for (const [, v] of got) {
    if (v == null) return null;
    data += v;
  }
  return meta.split('|')[3] === 'Z' ? await lzwDecompress(data) : data;
}

async function slotRemove(slot: number): Promise<void> {
  const key = SLOT_KEYS[slot];
  let meta: string | null = null;
  try {
    const cur = await AsyncStorage.getItem(key);
    if (cur && cur.startsWith('CHUNKED|')) meta = cur;
  } catch (e) {}
  const keys = slotChunkKeys(key, meta);
  try { if (keys.length) await AsyncStorage.multiRemove(keys); } catch (e) {}
  await AsyncStorage.removeItem(key);
  try { await AsyncStorage.removeItem(`${key}-sum`); } catch (e) {}
}

function summarizeGame(slot: number, g: Game): SlotSummary | null {
  if (!g.leagueId || !g.teamId || !g.teams.length) return null;
  const league = LEAGUES.find((l) => l.id === g.leagueId);
  const me = g.teams.find((x) => x.id === g.teamId);
  if (!league || !me) return null;
  const table = buildTable(g.teams, g.matches);
  const pos = Math.max(1, table.findIndex((r) => r.teamId === me.id) + 1);
  const totalWeeks = g.matches.length ? Math.max(...g.matches.map((m) => m.week)) + 1 : 34;
  return {
    slot,
    teamName: me.name,
    leagueId: league.id,
    leagueName: league.name,
    season: g.season,
    week: g.week,
    totalWeeks,
    pos,
    budget: me.budget,
    trophies: g.profile?.trophies?.length || 0,
    over: g.over,
    savedAt: g.savedAt || Date.now(),
  };
}

const lineup = (team: Team): Player[] =>
  team.xi.map((id) => team.players.find((p) => p.id === id)).filter((p): p is Player => isAvailable(p));

const activeCaptainFor = (team: Team, onPitch: Player[]): Player | undefined =>
  resolveOnPitchOrder(team.setPieces?.captain || [], onPitch, team.players)[0];

const staffMatchBonus = (team: Team, onPitch: Player[]) => {
  const asstStars = team.staff?.assistant?.stars || 0;
  const gkStars = team.staff?.gk?.stars || 0;
  const hasGK = onPitch.some((p) => p.pos === 'KL');
  return asstStars * 0.25 + (hasGK ? gkStars * 0.12 : 0);
};

const teamPower = (team: Team) => {
  const xi = lineup(team);
  if (!xi.length) return clamp(team.rating || 65, 30, 99);
  const slots = assignSlots(xi, team.formation);
  const cap = activeCaptainFor(team, xi);
  const capBonus = cap ? 0.35 + ((cap.rating - 65) * 0.01) : 0;
  const sBonus = staffMatchBonus(team, xi);
  const total = slots.reduce((sum, sl) => {
    if (!sl.player) return sum;
    return sum + Math.max(20, eff(sl.player) - fitPenalty(sl.player, sl.slotPos));
  }, 0);
  return clamp(total / xi.length + capBonus + sBonus, 30, 99);
};

const liveEff = (p: Player, energy: number) => eff(p) - Math.max(0, (70 - energy) * 0.14);

const livePower = (
  xi: Player[],
  energies: Record<string, number>,
  formation: string,
  setPieces?: SetPieceAssignments,
  extraBonus = 0,
  fallbackRating = 65
) => {
  if (!xi.length) return clamp(fallbackRating, 30, 99);
  const slots = assignSlots(xi, formation);
  const cap = setPieces ? resolveOnPitchOrder(setPieces.captain || [], xi, xi)[0] : undefined;
  const capBonus = cap ? 0.35 + ((cap.rating - 65) * 0.01) : 0;
  const total = slots.reduce((sum, sl) => {
    if (!sl.player) return sum;
    const en = energies[sl.player.id] ?? 100;
    return sum + Math.max(20, liveEff(sl.player, en) - fitPenalty(sl.player, sl.slotPos));
  }, 0);
  return clamp(total / xi.length + capBonus + extraBonus, 30, 99);
};

function xiProblem(team: Team, lang: LangCode = 'tr'): string | null {
  const xi = lineup(team);
  if (!xi.length) return null;
  const slots = assignSlots(xi, team.formation);
  const outCount = slots.filter((sl) => sl.fit === 'out').length;
  if (outCount > 0) {
    return lang === 'tr'
      ? `${outCount} oyuncu mevki dışında oynuyor (güç cezası).`
      : `${outCount} player(s) playing out of position (rating penalty).`;
  }
  return null;
}

const WEIGHT: Record<Pos, number> = {
  KL: 0, STP: 1, SĞB: 1.2, SLB: 1.2, ÖL: 1.5, MO: 2.5, OO: 4.5, SĞK: 4.5, SLK: 4.5, ST: 7,
};
const ASSIST_WEIGHT: Record<Pos, number> = {
  KL: 0.1, STP: 0.6, SĞB: 2.6, SLB: 2.6, ÖL: 2.2, MO: 4.5, OO: 6.5, SĞK: 5.5, SLK: 5.5, ST: 3.0,
};

type GoalKind = 'normal' | 'header' | 'set_piece' | 'cut_inside' | 'penalty';

function avgHeightOf(players: Player[], filterPos?: Pos[]): number {
  const pool = filterPos ? players.filter((p) => filterPos.includes(p.pos)) : players;
  const list = pool.length ? pool : players;
  if (!list.length) return 180;
  return list.reduce((s, p) => s + (p.height || 180), 0) / list.length;
}

function aerialEdge(atkXI: Player[], defXI: Player[], atkStyle?: Style): number {
  const atkTall = avgHeightOf(atkXI, ['ST', 'STP', 'OO']);
  const defTall = avgHeightOf(defXI, ['STP', 'KL', 'ÖL']);
  const hasTower = atkXI.some((p) => p.pos === 'ST' && (p.height || 180) >= 188);
  const styleBonus = atkStyle ? STYLES[atkStyle].aerialBonus : 0;
  return clamp((atkTall - defTall) * 0.018 + (hasTower ? 0.05 : 0) + styleBonus, -0.16, 0.28);
}

function physicalDuelFactor(hXI: Player[], aXI: Player[], hStyle: Style, aStyle: Style): { hMult: number; aMult: number } {
  const hHeavyDef = hXI.filter((p) => (p.pos === 'STP' || p.pos === 'ÖL') && (p.weight || 75) >= 80).length;
  const aHeavyDef = aXI.filter((p) => (p.pos === 'STP' || p.pos === 'ÖL') && (p.weight || 75) >= 80).length;
  const hDefRelief = hStyle === 'Savunma' ? clamp(hHeavyDef * 0.025, 0, 0.08) : clamp(hHeavyDef * 0.01, 0, 0.04);
  const aDefRelief = aStyle === 'Savunma' ? clamp(aHeavyDef * 0.025, 0, 0.08) : clamp(aHeavyDef * 0.01, 0, 0.04);
  const hAerial = aerialEdge(hXI, aXI);
  const aAerial = aerialEdge(aXI, hXI);
  return {
    hMult: clamp(1 + hAerial * 0.65 - aDefRelief, 0.82, 1.22),
    aMult: clamp(1 + aAerial * 0.65 - hDefRelief, 0.82, 1.22),
  };
}

function playerDrainPerMin(p: Player, style: Style, pressMult = 1.0, fitnessStars = 0): number {
  const fitReduction = 1 - clamp(fitnessStars * 0.03, 0, 0.15);
  const base = (STYLES[style]?.drain ?? 0.56) * pressMult * fitReduction;
  const h = p.height || 180;
  const w = p.weight || 75;
  const bmiLike = w - (h - 100);
  const isAgile = bmiLike <= -2 || w <= 72;
  const isHeavy = bmiLike >= 4 || w >= 86;

  let mod = 1.0;
  if ((style === 'Hücum' || style === 'Gegenpres' || style === 'Komple Hücum') && isAgile) mod = 0.85;
  else if ((style === 'Savunma' || style === 'Kontra Atak' || style === 'Uzun Top' || style === 'Komple Savunma') && isHeavy) mod = 0.88;
  else if (isHeavy) mod = 1.08;
  else if (isAgile) mod = 0.95;

  return clamp(base * mod, 0.30, 0.92);
}

function pickScorerWithOrderedSetPiece(
  xi: Player[],
  aerialBoost = 0,
  style?: Style,
  setPieces?: SetPieceAssignments
): { scorer: Player; goalKind: GoalKind } {
  const wMult = style ? STYLES[style].wingerBonus : 1.0;
  const freeKickOrder = setPieces
    ? resolveOnPitchOrder([...(setPieces.shortFreeKick || []), ...(setPieces.longFreeKick || [])], xi, xi)
    : [];
  const taker = freeKickOrder[0];

  const w = xi.map((p) => {
    let base = WEIGHT[p.pos] * eff(p) + 1;
    if (p.pos === 'SĞK' || p.pos === 'SLK') base *= wMult;
    if (isInvertedWinger(p)) base *= 1.18;
    if (p.pos === 'ST' && (p.height || 180) >= 188) base *= 1 + Math.max(0, aerialBoost);
    if (taker && p.id === taker.id) base *= 1.25;
    return base;
  });
  let r = Math.random() * w.reduce((a, b) => a + b, 0);
  let scorer = xi[xi.length - 1];
  for (let i = 0; i < xi.length; i++) {
    r -= w[i];
    if (r <= 0) { scorer = xi[i]; break; }
  }

  const isDesignatedTaker = !!taker && scorer.id === taker.id;
  if (isDesignatedTaker && Math.random() < 0.36) return { scorer, goalKind: 'set_piece' };

  const canHeader = (scorer.pos === 'ST' || scorer.pos === 'STP') && (scorer.height || 180) >= 184;
  if (canHeader && Math.random() < clamp(0.28 + aerialBoost * 1.4, 0.15, 0.65)) {
    return { scorer, goalKind: Math.random() < 0.52 ? 'set_piece' : 'header' };
  }
  if (isInvertedWinger(scorer) && Math.random() < 0.45) return { scorer, goalKind: 'cut_inside' };
  return { scorer, goalKind: 'normal' };
}

function pickAssisterWithOrderedCorner(
  xi: Player[],
  scorerId: string,
  goalKind: GoalKind,
  setPieces?: SetPieceAssignments
): Player | null {
  if (goalKind === 'penalty') return null;
  if (Math.random() > 0.82) return null;

  const cornerOrder = setPieces
    ? resolveOnPitchOrder([...(setPieces.rightCorner || []), ...(setPieces.leftCorner || [])], xi, xi)
    : [];
  const preferredCorner = cornerOrder.find((p) => p.id !== scorerId);
  if (goalKind === 'set_piece' && preferredCorner && Math.random() < 0.65) return preferredCorner;

  const cands = xi.filter((p) => p.id !== scorerId);
  if (!cands.length) return null;
  const w = cands.map((p) => {
    let base = ASSIST_WEIGHT[p.pos] * eff(p) + 1;
    if (isDirectWinger(p)) base *= 1.22;
    if (p.foot === 'Çift') base *= 1.08;
    if (cornerOrder[0]?.id === p.id) base *= 1.25;
    return base;
  });
  let r = Math.random() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < cands.length; i++) {
    r -= w[i];
    if (r <= 0) return cands[i];
  }
  return cands[cands.length - 1];
}

function buildGoalCommentary(teamName: string, scorer: Player, goalKind: GoalKind, assist: Player | null, lang: LangCode = 'tr'): string {
  const tr = lang === 'tr';
  const clubPrefix = teamName ? `[${teamName}] ` : '';
  if (goalKind === 'penalty') {
    return tr
      ? pick([
          `⚽ GOOOL! ${clubPrefix}${scorer.name} penaltıda kaleciyi ters köşeye yatırdı ve topu ağlara gönderdi!`,
          `⚽ GOOOL! ${clubPrefix}${scorer.name} beyaz noktadan soğukkanlı bir vuruşla fileleri sarstı!`,
          `⚽ GOOOL! ${clubPrefix}${scorer.name} penaltıyı üst köşeye çaktı, kaleci çaresiz!`,
        ])
      : pick([
          `⚽ GOAL! ${clubPrefix}${scorer.name} sends the keeper the wrong way from the spot!`,
          `⚽ GOAL! ${clubPrefix}${scorer.name} buries the penalty coolly into the corner!`,
        ]);
  }
  if (goalKind === 'set_piece') {
    return assist
      ? (tr
          ? pick([
              `⚽ GOOOL! ${clubPrefix}${assist.name} duran toptan harika kesti, ${scorer.name} arka direkte topu ağlarla buluşturdu!`,
              `⚽ GOOOL! ${clubPrefix}Duran top organizasyonu! ${assist.name}'in ortasında ${scorer.name} mükemmel bitirdi!`,
            ])
          : `⚽ GOAL! ${clubPrefix}Brilliant set-piece delivery from ${assist.name} and ${scorer.name} finishes it off!`)
      : (tr
          ? pick([
              `⚽ GOOOL! ${clubPrefix}${scorer.name} serbest vuruştan barajın üstünden doksana astı! Olağanüstü bir gol!`,
              `⚽ GOOOL! ${clubPrefix}${scorer.name} frikikten harika vurdu, top ağlarda!`,
            ])
          : `⚽ GOAL! ${clubPrefix}${scorer.name} curls a sensational free-kick straight into the top corner!`);
  }
  if (goalKind === 'header') {
    return assist
      ? (tr
          ? pick([
              `⚽ GOOOL! ${clubPrefix}${assist.name} kanattan adrese teslim ortaladı, ${scorer.name} yükselip kafayla ağları sarstı!`,
              `⚽ GOOOL! ${clubPrefix}${assist.name}'in ortasına müthiş yükselen ${scorer.name} kafayla topu köşeye bıraktı!`,
            ])
          : `⚽ GOAL! ${clubPrefix}Pinpoint cross from ${assist.name} and ${scorer.name} powers home a header!`)
      : (tr
          ? `⚽ GOOOL! ${clubPrefix}${scorer.name} ceza sahasında herkesin üstünden yükselip kafayla golü attı!`
          : `⚽ GOAL! ${clubPrefix}${scorer.name} rises highest in the box to nod it home!`);
  }
  if (goalKind === 'cut_inside') {
    return assist
      ? (tr
          ? pick([
              `⚽ GOOOL! ${clubPrefix}${assist.name} topu kanada açtı, ${scorer.name} içeri kat edip uzak köşeye plaseledi!`,
              `⚽ GOOOL! ${clubPrefix}${scorer.name}, ${assist.name}'in pasıyla içe kıvrıldı ve nefis bir şutla ağları buldu!`,
            ])
          : `⚽ GOAL! ${clubPrefix}${scorer.name} cuts inside off ${assist.name}'s pass and curls it into the far corner!`)
      : (tr
          ? `⚽ GOOOL! ${clubPrefix}${scorer.name} kanattan içeri kat etti, rakibini eksiltti ve harika bir vuruşla golü buldu!`
          : `⚽ GOAL! ${clubPrefix}${scorer.name} cuts inside from the flank and whips a beauty into the net!`);
  }
  return assist
    ? (tr
        ? pick([
            `⚽ GOOOL! ${clubPrefix}${assist.name} savunmanın arkasına harika bir ara pası attı, ${scorer.name} karşı karşıya affetmedi!`,
            `⚽ GOOOL! ${clubPrefix}${assist.name} ceza sahasına çevirdi, ${scorer.name} tek vuruşla topu ağlara yolladı!`,
            `⚽ GOOOL! ${clubPrefix}Muhteşem organizasyon! ${assist.name} al da at dedi, ${scorer.name} topu filelerle buluşturdu!`,
          ])
        : pick([
            `⚽ GOAL! ${clubPrefix}${assist.name} threads a sublime through ball and ${scorer.name} slots it home!`,
            `⚽ GOAL! ${clubPrefix}${assist.name} squares it across the box and ${scorer.name} fires it into the net!`,
          ]))
    : (tr
        ? pick([
            `⚽ GOOOL! ${clubPrefix}${scorer.name} ceza sahası dışından sert vurdu, top direğin dibinden ağlara gitti!`,
            `⚽ GOOOL! ${clubPrefix}${scorer.name} savunmayı çalımlayıp kalecinin yanından topu filelere gönderdi!`,
          ])
        : `⚽ GOAL! ${clubPrefix}${scorer.name} strikes fiercely into the back of the net!`);
}

function buildAttackCommentary(teamName: string, actorName: string, style: Style, lang: LangCode = 'tr'): string {
  const tr = lang === 'tr';
  const club = teamName || (tr ? 'Takım' : 'The side');
  if (!tr) {
    if (style === 'Kanat Oyunu') return `🎙️ ${club} stretches play wide — ${actorName} sprints down the touchline and whips a dangerous cross into the box!`;
    if (style === 'Tiki Taka') return `🎙️ Crisp one-touch triangles from ${club}; ${actorName} weaves between the lines looking for an opening.`;
    if (style === 'Kontra Atak') return `🎙️ Lightning counter-attack by ${club}! ${actorName} surges into open space at full pace!`;
    if (style === 'Uzun Top') return `🎙️ ${club} goes direct — a booming long ball finds ${actorName} battling the defenders in the air.`;
    if (style === 'Gegenpres') return `🎙️ Intense high press from ${club}! ${actorName} wins the ball high up and drives straight at goal!`;
    return pick([
      `🎙️ ${club} builds momentum; ${actorName} glides past a marker and probes the penalty area.`,
      `🎙️ Dangerous spell for ${club}! ${actorName} picks up the ball in pocket space and threads a pass forward.`,
    ]);
  }
  if (style === 'Kanat Oyunu') {
    return pick([
      `🎙️ ${club} oyunu kanada açtı! ${actorName} çizgiye kadar inip ceza sahasına tehlikeli bir orta kesti!`,
      `🎙️ ${club} kenardan bindiriyor; ${actorName} rakibini süratiyle geçip arka direğe doğru ortaladı.`,
    ]);
  }
  if (style === 'Tiki Taka') {
    return pick([
      `🎙️ ${club} kısa ve seri paslarla rakip yarı sahaya yerleşti; ${actorName} dar alanda şık paslarla boşluk arıyor.`,
      `🎙️ ${club} orta sahada üçgenler kuruyor; ${actorName} savunma bloğunu açacak ara pasını denedi.`,
    ]);
  }
  if (style === 'Kontra Atak') {
    return pick([
      `🎙️ ${club} yıldırım gibi kontraya çıktı! ${actorName} topu kaptığı gibi rakip savunmanın üstüne hızla gidiyor!`,
      `🎙️ Hızlı geçiş hücumu! ${club} cephesinde ${actorName} boş alana sarkıp savunmayı dengesiz yakaladı.`,
    ]);
  }
  if (style === 'Uzun Top') {
    return pick([
      `🎙️ ${club} savunmadan uzun bir dikey top gönderdi; ${actorName} hava topunu indirip takımını hücuma taşıdı.`,
      `🎙️ ${club} orta sahayı tek uzun pasla geçti, ${actorName} savunma arkasına koşusunu yaptı.`,
    ]);
  }
  if (style === 'Gegenpres') {
    return pick([
      `🎙️ ${club} ön alanda boğucu bir baskı kurdu! ${actorName} topu tehlikeli bölgede kapıp kaleye yöneldi!`,
      `🎙️ Rakibi hataya zorlayan ${club} anında hücuma geçti; ${actorName} ceza sahası yayında topla buluştu.`,
    ]);
  }
  return pick([
    `🎙️ ${club} etkili geliyor! ${actorName} çalımla rakibinden sıyrıldı ve ceza sahasına sokuldu.`,
    `🎙️ ${club} baskıyı artırdı; ${actorName} topu önüne alıp savunma arasına tehlikeli bir pas bıraktı.`,
    `🎙️ ${club} hızlı paslaşmalarla rakip kaleye yüklendi, ${actorName} şut açısı arıyor.`,
  ]);
}

function buildMissCommentary(teamName: string, shooterName: string, isBigChance: boolean, lang: LangCode = 'tr'): string {
  const tr = lang === 'tr';
  const club = teamName ? ` (${teamName})` : '';
  if (!tr) {
    return isBigChance
      ? pick([
          `⚡ BIG CHANCE! ${shooterName}${club} fires from close range, but the goalkeeper pulls off a stunning fingertip save!`,
          `⚡ SO CLOSE! ${shooterName}${club} rattles the crossbar with a thunderous strike!`,
          `⚡ HUGE OPPORTUNITY! ${shooterName}${club} goes one-on-one and drags the shot inches wide of the post!`,
        ])
      : pick([
          `🧤 ${shooterName}${club} tries his luck from distance, comfortably gathered by the keeper.`,
          `✖ ${shooterName}${club} gets a shot away under pressure, but it sails over the bar.`,
        ]);
  }
  if (isBigChance) {
    return pick([
      `⚡ NET POZİSYON KAÇTI! ${shooterName}${club} kaleciyle karşı karşıya vurdu, kaleci parmaklarının ucuyla kornere çeldi!`,
      `⚡ DİREKTEN DÖNDÜ! ${shooterName}${club} ceza sahası içinden müthiş vurdu, top üst direkten oyun alanına döndü!`,
      `⚡ İNANILMAZ FIRSAT! ${shooterName}${club} altıpas önünde şutunu çekti, top direğin santimetreler yanından auta çıktı!`,
      `⚡ SON ANDA MÜDAHALE! ${shooterName}${club} golle burun buruna geldi ama savunma çizgi önünden çıkardı!`,
    ]);
  }
  return pick([
    `🧤 ${shooterName}${club} ceza sahası dışından şansını denedi, kaleci uzanıp topu kontrol etti.`,
    `✖ ${shooterName}${club} baskı altında vurdu, top kalenin üzerinden auta gitti.`,
    `✖ ${shooterName}${club} açısını bulup sert şut çekti ancak top yan ağlarda kaldı.`,
  ]);
}

function formatGoalEvent(
  minute: number,
  team: 'home' | 'away',
  teamName: string,
  scorer: Player,
  goalKind: GoalKind,
  assist: Player | null
): MatchEvent {
  const baseEvent: MatchEvent = {
    minute, team, player: scorer.name, pid: scorer.id, kind: 'goal',
    assist: assist?.name, assistId: assist?.id,
    commentary: buildGoalCommentary(teamName, scorer, goalKind, assist),
  };
  if (goalKind === 'penalty') return { ...baseEvent, detail: 'penalty' };
  if (goalKind === 'set_piece') return { ...baseEvent, detail: 'set_piece' };
  if (goalKind === 'header') return { ...baseEvent, detail: 'header' };
  if (goalKind === 'cut_inside') return { ...baseEvent, detail: 'cut_inside' };
  return baseEvent;
}

function pickOwnGoalPlayer(xi: Player[]): Player | null {
  if (!xi.length) return null;
  const def = xi.filter((p) => p.pos === 'STP' || p.pos === 'SĞB' || p.pos === 'SLB');
  const pool = def.length && Math.random() < 0.75 ? def : xi.filter((p) => p.pos !== 'KL');
  return pool.length ? pick(pool) : null;
}
function ownGoalEvent(minute: number, beneficiary: 'home' | 'away', og: Player, commentary?: string): MatchEvent {
  return { minute, team: beneficiary, player: og.name, pid: '', kind: 'goal', detail: 'own_goal', commentary };
}

function pickCardTarget(xi: Player[]): Player | null {
  if (!xi.length) return null;
  const outfield = xi.filter((p) => p.pos !== 'KL');
  if (outfield.length && Math.random() < 0.95) return pick(outfield);
  return pick(xi);
}

function simulatePenalties(hOrder: Player[], aOrder: Player[]) {
  let h = 0, a = 0;
  for (let i = 0; i < 5; i++) {
    const hp = hOrder[i % Math.max(1, hOrder.length)];
    const ap = aOrder[i % Math.max(1, aOrder.length)];
    const hProb = clamp(0.74 + ((hp?.rating ?? 70) - 70) * 0.005, 0.62, 0.92);
    const aProb = clamp(0.74 + ((ap?.rating ?? 70) - 70) * 0.005, 0.62, 0.92);
    if (Math.random() < hProb) h++;
    if (Math.random() < aProb) a++;
  }
  let idx = 5;
  while (h === a) {
    const hp = hOrder[idx % Math.max(1, hOrder.length)];
    const ap = aOrder[idx % Math.max(1, aOrder.length)];
    const hProb = clamp(0.72 + ((hp?.rating ?? 70) - 70) * 0.005, 0.6, 0.9);
    const aProb = clamp(0.72 + ((ap?.rating ?? 70) - 70) * 0.005, 0.6, 0.9);
    if (Math.random() < hProb) h++;
    if (Math.random() < aProb) a++;
    idx++;
  }
  return { penH: h, penA: a };
}

function simulateMatch(home: Team, away: Team, neutral = false) {
  const hf = FORMATIONS[home.formation] || FORMATIONS['4-2-3-1'];
  const af = FORMATIONS[away.formation] || FORMATIONS['4-2-3-1'];
  const hs = STYLES[home.style], as = STYLES[away.style];
  const hxi = lineup(home), axi = lineup(away);
  const diff = (teamPower(home) - teamPower(away)) / 12;
  const phys = physicalDuelFactor(hxi, axi, home.style, away.style);
  const lh = (neutral ? 1.3 : 1.45) * Math.exp(diff * 0.5) * hf.atk * hs.atk * af.conc * as.conc * phys.hMult;
  const la = (neutral ? 1.3 : 1.15) * Math.exp(-diff * 0.5) * af.atk * as.atk * hf.conc * hs.conc * phys.aMult;
  const hg = poisson(lh);
  const ag = poisson(la);
  const minute = () => 1 + Math.floor(Math.random() * 90);
  const events: MatchEvent[] = [];

  const hAerial = aerialEdge(hxi, axi, home.style);
  const aAerial = aerialEdge(axi, hxi, away.style);

  for (let i = 0; i < hg; i++) {
    const ogH = Math.random() < 0.035 ? pickOwnGoalPlayer(axi) : null;
    if (ogH) { events.push(ownGoalEvent(minute(), 'home', ogH)); continue; }
    if (hxi.length) {
      const { scorer, goalKind } = pickScorerWithOrderedSetPiece(hxi, hAerial, home.style, home.setPieces);
      const a = pickAssisterWithOrderedCorner(hxi, scorer.id, goalKind, home.setPieces);
      events.push(formatGoalEvent(minute(), 'home', home.name, scorer, goalKind, a));
    }
  }
  for (let i = 0; i < ag; i++) {
    const ogA = Math.random() < 0.035 ? pickOwnGoalPlayer(hxi) : null;
    if (ogA) { events.push(ownGoalEvent(minute(), 'away', ogA)); continue; }
    if (axi.length) {
      const { scorer, goalKind } = pickScorerWithOrderedSetPiece(axi, aAerial, away.style, away.setPieces);
      const a = pickAssisterWithOrderedCorner(axi, scorer.id, goalKind, away.setPieces);
      events.push(formatGoalEvent(minute(), 'away', away.name, scorer, goalKind, a));
    }
  }

  const yellowCount = rnd(1, 4);
  const matchY = new Map<string, number>();
  const sentOff = new Set<string>();
  for (let i = 0; i < yellowCount; i++) {
    const isH = Math.random() < 0.5;
    const pool = (isH ? hxi : axi).filter((p) => !sentOff.has(p.id));
    const p = pickCardTarget(pool);
    if (!p) continue;
    const prev = matchY.get(p.id) || 0;
    if (prev >= 1) {
      sentOff.add(p.id);
      events.push({ minute: minute(), team: isH ? 'home' : 'away', player: p.name, pid: p.id, kind: 'red', detail: 'second_yellow' });
    } else {
      matchY.set(p.id, 1);
      events.push({ minute: minute(), team: isH ? 'home' : 'away', player: p.name, pid: p.id, kind: 'yellow' });
    }
  }
  if (Math.random() < 0.14) {
    const isH = Math.random() < 0.5;
    const pool = (isH ? hxi : axi).filter((p) => !sentOff.has(p.id));
    const p = pickCardTarget(pool);
    if (p) events.push({ minute: minute(), team: isH ? 'home' : 'away', player: p.name, pid: p.id, kind: 'red', detail: 'direct' });
  }

  events.sort((a, b) => a.minute - b.minute);
  return { hg, ag, events };
}

function collectCards(events: MatchEvent[]) {
  const yellowMap = new Map<string, number>();
  const redMap = new Map<string, 'direct' | 'second_yellow'>();
  events.forEach((e) => {
    if (e.kind === 'yellow') {
      yellowMap.set(e.pid, (yellowMap.get(e.pid) || 0) + 1);
    } else if (e.kind === 'red') {
      const kind = e.detail === 'second_yellow' ? 'second_yellow' : 'direct';
      redMap.set(e.pid, kind);
      if (kind === 'second_yellow') yellowMap.set(e.pid, Math.max(0, (yellowMap.get(e.pid) || 0) - 1));
    }
  });
  return { yellowMap, redMap };
}

const INJURY_REASONS_TR = [
  'Adale Zorlanması', 'Hamstring Sakatlığı', 'Diz Burkulması',
  'Ayak Bileği Burkulması', 'Kas Yırtılması', 'Kasık Zorlanması', 'Baldır Sakatlığı',
];
const INJURY_REASONS_EN = [
  'Muscle Strain', 'Hamstring Injury', 'Knee Sprain',
  'Ankle Sprain', 'Muscle Tear', 'Groin Strain', 'Calf Injury',
];
function pickInjuryReason(lang: LangCode = 'tr'): string {
  return pick(lang === 'tr' ? INJURY_REASONS_TR : INJURY_REASONS_EN);
}

function applyCardOutcome(
  p: Player,
  yellowMap: Map<string, number>,
  redMap: Map<string, 'direct' | 'second_yellow'>,
  isMyTeam: boolean,
  news: string[],
  lang: LangCode = 'tr'
): { yellows: number; reds: number; susp: number; suspReason?: string } {
  if (p.susp > 0) {
    const nextS = p.susp - 1;
    return { yellows: p.yellows, reds: p.reds, susp: nextS, suspReason: nextS > 0 ? p.suspReason : undefined };
  }
  const addY = yellowMap.get(p.id) || 0;
  const redKind = redMap.get(p.id);
  const nextYellows = p.yellows + addY;
  let nextReds = p.reds;
  let nextSusp = 0;
  let nextSuspReason: string | undefined = undefined;

  if (addY > 0 && Math.floor(nextYellows / 4) > Math.floor(p.yellows / 4)) {
    nextSusp += 1;
    nextSuspReason = lang === 'tr' ? '4 Sarı Kart Sınırı' : '4 Yellow Cards Accumulation';
    if (isMyTeam) news.push(tNews(lang, 'susp', { player: p.name }));
  }
  if (redKind) {
    const ban = redKind === 'direct' ? 2 : 1;
    nextReds += 1;
    nextSusp += ban;
    nextSuspReason = redKind === 'direct'
      ? (lang === 'tr' ? 'Direkt Kırmızı Kart' : 'Direct Red Card')
      : (lang === 'tr' ? 'Çift Sarıdan Kırmızı Kart' : 'Second Yellow Red Card');
    if (isMyTeam) news.push(tNews(lang, 'red', { player: p.name, ban }));
  }
  return { yellows: nextYellows, reds: nextReds, susp: nextSusp, suspReason: nextSuspReason };
}

function tickLoanPlayer(
  p: Player,
  news: string[],
  returnPool: Player[],
  staff?: Partial<Record<CoachRole, StaffCoach>>,
  trainingFacilityLevel = 1,
  lang: LangCode = 'tr'
): { player: Player | null; returned?: Player } {
  if (p.loanStatus === 'loaned_out' && typeof p.loanWeeks === 'number') {
    const rem = p.loanWeeks - 1;
    if (rem <= 0) {
      const gained = weeklyDevGain(p, true, staff, 'Dengeli', trainingFacilityLevel);
      const grown = applyBalancedGrowth(p, gained);
      if (grown.leveled) news.push(tNews(lang, 'dev', { player: grown.player.name, rating: grown.player.rating }));
      news.push(tNews(lang, 'loan_ret', { player: grown.player.name, club: p.loanClub || '' }));
      return {
        player: {
          ...grown.player,
          loanStatus: 'none', loanClub: undefined, loanWeeks: undefined, loanWageShare: undefined, buyOptionFee: undefined,
          morale: clamp(grown.player.morale + 5, 40, 100),
        },
      };
    }
    const gained = weeklyDevGain(p, true, staff, 'Dengeli', trainingFacilityLevel);
    const grown = applyBalancedGrowth(p, gained);
    if (grown.leveled) news.push(tNews(lang, 'dev', { player: grown.player.name, rating: grown.player.rating }));
    return { player: { ...grown.player, loanWeeks: rem } };
  }

  if (p.loanStatus === 'loaned_in' && typeof p.loanWeeks === 'number') {
    const rem = p.loanWeeks - 1;
    if (rem <= 0) {
      const returned: Player = { ...p, loanStatus: 'none', loanWeeks: undefined, loanFee: undefined, buyOptionFee: undefined, sellLockSeason: undefined };
      returnPool.push(returned);
      news.push(tNews(lang, 'loan_end', { player: p.name }));
      return { player: null, returned };
    }
    return { player: { ...p, loanWeeks: rem } };
  }

  return { player: p };
}

function maybeGenerateIncomingOffer(
  myTeam: Team,
  existingOffers: IncomingOffer[],
  week: number,
  season: number,
  buyers: Team[] = []
): IncomingOffer | null {
  const candidates = myTeam.players.filter(
    (p) =>
      !p.retiring &&
      p.loanStatus === 'none' &&
      p.sellLockSeason !== season &&
      !existingOffers.some((o) => o.playerId === p.id)
  );
  if (!candidates.length) return null;
  const listed = candidates.filter((p) => p.forSale || p.forLoan);
  const pool = listed.length > 0 && Math.random() < 0.75 ? listed : candidates;
  const target = pick(pool);
  const isLoan = target.forLoan || (!target.forSale && Math.random() < 0.35);
  const amount = isLoan
    ? +(Math.max(0.2, Math.round(target.val * 0.18 * 10) / 10)).toFixed(1)
    : +(Math.max(0.5, Math.round(target.val * (0.95 + Math.random() * 0.25) * 10) / 10)).toFixed(1);
  const maxAmount = +(Math.max(amount + 0.5, amount * 1.2)).toFixed(1);
  const buyerPool = buyers.filter((b) => b.id !== myTeam.id && b.budget >= amount && b.players.length < 35 && b.rating >= target.rating - 12);
  if (!buyerPool.length) return null;
  const buyerClub = pick(buyerPool);

  return {
    id: `off-${uid()}`,
    playerId: target.id,
    club: buyerClub.name,
    clubId: buyerClub.id,
    intent: isLoan ? 'loan' : 'buy',
    amount,
    maxAmount,
    buyOptionFee: isLoan ? +(Math.max(1.0, Math.round(target.val * 1.15 * 10) / 10)).toFixed(1) : undefined,
    round: 1,
    expiresWeek: week + 2,
  };
}

function generateJobOffers(
  profile: ManagerProfile,
  currentLeagueId: string,
  currentTeamName: string,
  count: number,
  quotas: Record<string, QuotaEntry>,
  relegatedOrDismissed: boolean,
  seasonSuccessBonus: number,
  lang: LangCode
): JobOffer[] {
  const stars = computeManagerStars(profile);
  // Teklifler menajer yıldızına göre: düşük yıldızlı menajere daha küçük, yüksek yıldızlıya büyük kulüpler gelir
  const upper = relegatedOrDismissed ? 0.5 : 1 + Math.min(0.5, seasonSuccessBonus * 0.15);
  const lower = 1.5;

  const candidates: JobOffer[] = [];
  const allJobs: { job: JobOffer; gap: number }[] = [];
  LEAGUES.forEach((lg) => {
    const q = quotas[lg.id] ?? { ucl: lg.ucl, uel: lg.uel, uecl: lg.uecl };
    lg.teams.forEach((sd, idx) => {
      if (sd.name === currentTeamName) return;
      const tStars = teamStarRating(sd.rating);
      const cupNote = q.ucl > 0 ? `${tCupShort(lang, 'UCL')} / ${tCupShort(lang, 'UEL')}` : tLeagueCupName(lang, lg);
      const job: JobOffer = {
        id: `job-${lg.id}-${idx}-${uid()}`,
        leagueId: lg.id,
        teamIndex: idx,
        teamName: sd.name,
        leagueName: tLeagueName(lang, lg),
        country: tCountryName(lang, lg.country),
        rating: sd.rating,
        budget: Math.max(4, Math.round(Math.pow(Math.max(1, sd.rating - 55), 2) / 6)),
        cupNote,
        minStars: Math.max(0.5, tStars - 1),
        reasonTag: lg.id === currentLeagueId ? tLeagueName(lang, lg) : tCountryName(lang, lg.country),
      };
      allJobs.push({ job, gap: Math.abs(tStars - stars) });
      if (tStars <= stars + upper && tStars >= stars - lower) candidates.push(job);
    });
  });
  if (candidates.length < Math.max(1, count)) {
    allJobs.sort((x, y) => x.gap - y.gap);
    allJobs.slice(0, 8).forEach(({ job }) => { if (!candidates.some((c) => c.teamName === job.teamName)) candidates.push(job); });
  }

  if (candidates.length === 0) {
    const fallbackLg = LEAGUES.find((l) => l.id === currentLeagueId) || LEAGUES[0];
    const fallbackSeed = fallbackLg.teams.find((x) => x.name !== currentTeamName) || fallbackLg.teams[0];
    const fallbackIdx = Math.max(0, fallbackLg.teams.findIndex((x) => x.name === fallbackSeed.name));
    return [
      {
        id: `job-fb-${uid()}`,
        leagueId: fallbackLg.id,
        teamIndex: fallbackIdx,
        teamName: fallbackSeed.name,
        leagueName: tLeagueName(lang, fallbackLg),
        country: tCountryName(lang, fallbackLg.country),
        rating: fallbackSeed.rating,
        budget: 10.0,
        cupNote: tLeagueCupName(lang, fallbackLg),
        minStars: 1,
      },
    ];
  }

  return shuffle(candidates).slice(0, Math.max(1, count));
}

type SimState = {
  min: number; hg: number; ag: number;
  myXI: Player[]; myBench: Player[];
  oppXI: Player[]; oppBench: Player[];
  energy: Record<string, number>;
  matchYellows: Record<string, number>;
  events: MatchEvent[];
  subsUsed: number; aiSubsUsed: number;
  playedIds: string[];
  penH?: number; penA?: number;
  done: boolean;
  stats: MatchStats;
  shotLog: Record<string, { shots: number; onTarget: number; goals: number; assists: number; yellows: number; reds: number }>;
  attackBarHome: number;
  activeAttackSide: 'home' | 'away' | null;
};


// ---------- MAÇ GÜNÜ: HAVA, SEYİRCİ, HAKEM, SAVUNMA SERTLİĞİ, VAR ----------
type DefenseHardness = 'Yumuşak' | 'Orta' | 'Sert';
const DEFENSE_LEVELS: DefenseHardness[] = ['Yumuşak', 'Orta', 'Sert'];
const DEF_HARD_MOD: Record<DefenseHardness, { card: number; pen: number; conc: number; drain: number }> = {
  'Yumuşak': { card: 0.78, pen: 0.85, conc: 1.05, drain: 0.97 },
  'Orta': { card: 1.0, pen: 1.0, conc: 1.0, drain: 1.0 },
  'Sert': { card: 1.4, pen: 1.25, conc: 0.94, drain: 1.05 },
};
const tDefHard = (lang: LangCode, d: DefenseHardness): string =>
  lang === 'tr' ? d : d === 'Yumuşak' ? 'Soft' : d === 'Orta' ? 'Medium' : 'Hard';
const tDefHardDesc = (lang: LangCode, d: DefenseHardness): string =>
  lang === 'tr'
    ? d === 'Yumuşak' ? 'Az faul, az kart. Rakip biraz daha rahat gol arar.'
      : d === 'Orta' ? 'Dengeli savunma temasları.'
      : 'Sert müdahale: rakip gol şansı düşer, ama kart ve penaltı riski artar. Kartçı hakemle risk büyür.'
    : d === 'Yumuşak' ? 'Fewer fouls and cards. The opponent finds goals a bit easier.'
      : d === 'Orta' ? 'Balanced defending.'
      : 'Hard tackling: fewer chances conceded, but more cards and penalty risk. Worse with a card-happy referee.';

type RefereeInfo = { name: string; cardTend: number; penTend: number; avgYellow: number; avgRed: number; avgPen: number; cardLabel: string; penLabel: string };
type WeatherInfo = { kind: 'sunny' | 'cloudy' | 'rain' | 'wind' | 'snow' | 'hot'; icon: string; label: string; temp: number; passAcc: number; goalMult: number; drain: number; note: string };
type MatchDayInfo = {
  venue: string; neutral: boolean; capacity: number; attendancePct: number; attendance: number;
  reasons: { label: string; delta: number }[]; weather: WeatherInfo; referee: RefereeInfo; oppDef: DefenseHardness; homeMult: number;
};

function seedRand(str: string): () => number {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

const REF_FIRST = ['Marco', 'Daniel', 'Felix', 'Mehmet', 'Carlos', 'Anders', 'Luka', 'Sergei', 'Pierre', 'Hakan', 'Oliver', 'Stefano', 'Jorge', 'Bülent', 'Tomasz', 'Viktor', 'Emre', 'Nico'];
const REF_LAST = ['Brandt', 'Valdez', 'Kaya', 'Lindqvist', 'Moretti', 'Novak', 'Demir', 'Castell', 'Hoffer', 'Aydın', 'Rousseau', 'Petrov', 'Alves', 'Yıldız', 'Kowal', 'Haugen', 'Varga', 'Delmas'];

function computeMatchDay(ctx: {
  seed: string; lang: LangCode; kind: 'league' | 'euro' | 'cup'; stage?: string; week: number; totalWeeks: number;
  myTeam: Team; oppTeam: Team; iAmHome: boolean; neutral: boolean; mgrStars: number; mgrPlayed: number;
  myPos: number; tableLen: number; rel: number; targetRank: number; streak: number; titleRace: boolean;
}): MatchDayInfo {
  const tr = ctx.lang === 'tr';
  const R = seedRand(ctx.seed);

  // Hava
  const frac = ctx.totalWeeks > 0 ? clamp(ctx.week / ctx.totalWeeks, 0, 0.999) : 0;
  const month = Math.floor(frac * 10);
  const baseT = [27, 23, 17, 11, 6, 3, 4, 8, 13, 19][month];
  const temp = Math.round(baseT + (R() * 8 - 4));
  const w = R();
  let wk: WeatherInfo['kind'];
  if (temp <= 2 && w < 0.45) wk = 'snow';
  else if (temp >= 27 && w < 0.6) wk = 'hot';
  else if (w < 0.22) wk = 'rain';
  else if (w < 0.34) wk = 'wind';
  else if (w < 0.62) wk = 'cloudy';
  else wk = 'sunny';
  const WX: Record<WeatherInfo['kind'], { icon: string; tr: string; en: string; passAcc: number; goalMult: number; drain: number; noteTr: string; noteEn: string }> = {
    sunny: { icon: '☀️', tr: 'Güneşli', en: 'Sunny', passAcc: 0, goalMult: 1, drain: 1, noteTr: 'Ideal zemin; oyuna etkisi yok.', noteEn: 'Ideal pitch; no effect on play.' },
    cloudy: { icon: '☁️', tr: 'Bulutlu', en: 'Cloudy', passAcc: 0, goalMult: 1, drain: 1, noteTr: 'Normal koşullar.', noteEn: 'Normal conditions.' },
    rain: { icon: '🌧️', tr: 'Yağmurlu', en: 'Rainy', passAcc: -3, goalMult: 0.97, drain: 1, noteTr: 'Kaygan zemin: pas isabeti ve gol sayısı hafif düşer.', noteEn: 'Slick pitch: slightly lower pass accuracy and fewer goals.' },
    wind: { icon: '💨', tr: 'Rüzgârlı', en: 'Windy', passAcc: -2, goalMult: 0.99, drain: 1, noteTr: 'Rüzgâr uzun topları ve pas isabetini bozar.', noteEn: 'Wind disturbs long balls and passing.' },
    snow: { icon: '❄️', tr: 'Karlı', en: 'Snowy', passAcc: -4, goalMult: 0.96, drain: 1.06, noteTr: 'Ağır zemin: pas isabeti düşer, oyuncular daha çabuk yorulur.', noteEn: 'Heavy pitch: lower pass accuracy, faster fatigue.' },
    hot: { icon: '🥵', tr: 'Sıcak', en: 'Hot', passAcc: 0, goalMult: 1, drain: 1.1, noteTr: 'Sıcak hava: oyuncular daha çabuk yorulur.', noteEn: 'Hot weather: players tire faster.' },
  };
  const wx = WX[wk];
  const weather: WeatherInfo = { kind: wk, icon: wx.icon, label: tr ? wx.tr : wx.en, temp, passAcc: wx.passAcc, goalMult: wx.goalMult, drain: wx.drain, note: tr ? wx.noteTr : wx.noteEn };

  // Hakem
  const refName = `${REF_FIRST[Math.floor(R() * REF_FIRST.length)]} ${REF_LAST[Math.floor(R() * REF_LAST.length)]}`;
  const cardTend = 0.65 + R() * 0.85;
  const penTend = 0.6 + R() * 0.9;
  const referee: RefereeInfo = {
    name: refName, cardTend, penTend,
    avgYellow: +(3.4 * cardTend).toFixed(1),
    avgRed: +(0.12 * Math.pow(cardTend, 1.5)).toFixed(2),
    avgPen: +(0.26 * penTend).toFixed(2),
    cardLabel: cardTend < 0.85 ? (tr ? 'Sakin' : 'Lenient') : cardTend < 1.15 ? (tr ? 'Dengeli' : 'Balanced') : (tr ? 'Kart meraklısı' : 'Card-happy'),
    penLabel: penTend < 0.85 ? (tr ? 'Penaltıya isteksiz' : 'Reluctant on penalties') : penTend < 1.15 ? (tr ? 'Dengeli' : 'Balanced') : (tr ? 'Penaltıya yatkın' : 'Quick to point to the spot'),
  };

  // Rakip savunma sertliği
  const oppDef: DefenseHardness = ctx.oppTeam.defHard || (() => {
    const q = seedRand(`def-${ctx.oppTeam.name}`)();
    return q < 0.25 ? 'Yumuşak' : q < 0.75 ? 'Orta' : 'Sert';
  })();

  // Stadyum + seyirci
  const hostTeam = ctx.iAmHome ? ctx.myTeam : ctx.oppTeam;
  const isFinalVenue = ctx.neutral;
  const capacity = isFinalVenue
    ? 65000
    : Math.max(8000, Math.round((10000 + (hostTeam.rating - 50) * 1500 + (hostTeam.stadiumLevel || 1) * 3000) / 500) * 500);
  const reasons: { label: string; delta: number }[] = [];
  let pct: number;
  if (isFinalVenue) {
    pct = clamp(0.97 + R() * 0.03, 0.9, 1);
    reasons.push({ label: tr ? 'Final gecesi' : 'Final night', delta: 0.15 });
  } else {
    const base = clamp(0.4 + teamFanStars(hostTeam.name, hostTeam.rating) * 0.1, 0.5, 0.92) + R() * 0.06;
    let sum = 0;
    if (ctx.iAmHome) {
      const gap = teamStarRating(ctx.myTeam.rating) - ctx.mgrStars;
      if (gap > 0) {
        const d = -clamp(gap * 0.06 * clamp(1 - ctx.mgrPlayed / 40, 0.25, 1), 0, 0.18);
        reasons.push({ label: tr ? 'Tecrübesiz menajere tepki' : 'Reaction to the inexperienced manager', delta: d }); sum += d;
      }
      if (ctx.kind === 'league' && ctx.week >= 5 && ctx.myPos > ctx.tableLen - ctx.rel) {
        reasons.push({ label: tr ? 'Küme düşme hattı: taraftar tepkisi' : 'Relegation zone: fan protest', delta: -0.12 }); sum -= 0.12;
      } else if (ctx.kind === 'league' && ctx.week >= 8 && ctx.myPos > ctx.targetRank + 4) {
        reasons.push({ label: tr ? 'Hedeften uzak kalma tepkisi' : 'Falling short of the target', delta: -0.08 }); sum -= 0.08;
      }
      if (ctx.kind === 'league' && ctx.titleRace) { reasons.push({ label: tr ? 'Şampiyonluk yarışı heyecanı' : 'Title race excitement', delta: 0.08 }); sum += 0.08; }
      if (ctx.stage === 'Yarı Final') { reasons.push({ label: tr ? 'Kritik kupa gecesi' : 'Big cup night', delta: 0.06 }); sum += 0.06; }
      if (ctx.streak >= 3) { const d = Math.min(ctx.streak, 6) * 0.015; reasons.push({ label: tr ? `${ctx.streak} maçlık galibiyet serisi` : `${ctx.streak}-match winning run`, delta: d }); sum += d; }
      if (ctx.streak <= -3) { const d = -Math.min(-ctx.streak, 6) * 0.02; reasons.push({ label: tr ? `${-ctx.streak} maçlık mağlubiyet serisi` : `${-ctx.streak}-match losing run`, delta: d }); sum += d; }
    }
    if (wk === 'rain') { reasons.push({ label: tr ? 'Yağmur' : 'Rain', delta: -0.04 }); sum -= 0.04; }
    if (wk === 'snow') { reasons.push({ label: tr ? 'Kar' : 'Snow', delta: -0.07 }); sum -= 0.07; }
    if (wk === 'hot') { reasons.push({ label: tr ? 'Sıcak hava' : 'Heat', delta: -0.02 }); sum -= 0.02; }
    pct = clamp(base + sum, 0.22, 1);
  }
  const attendance = Math.round(capacity * pct / 100) * 100;
  const venue = isFinalVenue ? (tr ? 'Tarafsız final stadyumu' : 'Neutral final stadium') : (tr ? `${hostTeam.name} Stadyumu` : `${hostTeam.name} Stadium`);
  const homeMult = isFinalVenue ? 1 : 1 + (pct - 0.7) * 0.1;
  return { venue, neutral: isFinalVenue, capacity, attendancePct: pct, attendance, reasons, weather, referee, oppDef, homeMult };
}

function advanceMinute(
  st: SimState,
  myStyle: Style,
  oppStyle: Style,
  myForm: string,
  oppForm: string,
  myPress: PressLevel,
  mySetPieces: SetPieceAssignments,
  oppSetPieces: SetPieceAssignments,
  myStaff: Partial<Record<CoachRole, StaffCoach>> | undefined,
  oppStaff: Partial<Record<CoachRole, StaffCoach>> | undefined,
  iAmHome: boolean,
  neutral: boolean,
  knockout: boolean,
  aggBaseHome = 0,
  aggBaseAway = 0,
  myFallbackRating = 65,
  oppFallbackRating = 65,
  tempoCmd: MatchTempoCmd = 'normal',
  lang: LangCode = 'tr',
  myDef: DefenseHardness = 'Orta',
  oppDef: DefenseHardness = 'Orta',
  md?: MatchDayInfo
): SimState {
  if (st.done) return st;
  const nextMin = st.min + 1;
  const energy = { ...st.energy };
  const matchYellows = { ...st.matchYellows };

  let myXI = st.myXI;
  let oppXI = st.oppXI;
  let oppBench = st.oppBench;
  let aiSubsUsed = st.aiSubsUsed;
  const newEvents: MatchEvent[] = [];
  const L = (trS: string, enS: string) => (lang === 'tr' ? trS : enS);
  const myDefMod = DEF_HARD_MOD[myDef] || DEF_HARD_MOD['Orta'];
  const oppDefMod = DEF_HARD_MOD[oppDef] || DEF_HARD_MOD['Orta'];
  const wxDrain = md?.weather.drain ?? 1;
  const wxGoal = md?.weather.goalMult ?? 1;
  const wxPass = md?.weather.passAcc ?? 0;
  const crowd = md && !neutral ? md.homeMult : 1;
  const refCard = md?.referee.cardTend ?? 1;
  const refPen = md?.referee.penTend ?? 1;

  const myPMod = PRESS_MOD[myPress] || PRESS_MOD['Dengeli'];
  const myFitStars = myStaff?.fitness?.stars || 0;
  const oppFitStars = oppStaff?.fitness?.stars || 0;

  const tempoAtkMod = tempoCmd === 'all_out_attack' ? 1.18 : tempoCmd === 'time_waste' ? 0.80 : 1.0;
  const tempoConcMod = tempoCmd === 'all_out_attack' ? 1.16 : tempoCmd === 'time_waste' ? 0.82 : 1.0;
  const tempoDrainMod = tempoCmd === 'all_out_attack' ? 1.16 : tempoCmd === 'time_waste' ? 0.90 : 1.0;

  myXI.forEach((p) => {
    energy[p.id] = Math.max(35, (energy[p.id] ?? 100) - playerDrainPerMin(p, myStyle, myPMod.drain * tempoDrainMod * wxDrain * myDefMod.drain, myFitStars));
  });
  oppXI.forEach((p) => {
    energy[p.id] = Math.max(35, (energy[p.id] ?? 100) - playerDrainPerMin(p, oppStyle, 1.0 * wxDrain * oppDefMod.drain, oppFitStars));
  });

  if ((nextMin === 65 || nextMin === 78) && aiSubsUsed < 3 && oppBench.length > 0) {
    const tiredOut = [...oppXI]
      .filter((p) => p.pos !== 'KL')
      .sort((a, b) => ((energy[a.id] ?? 100) - (matchYellows[a.id] ? 18 : 0)) - ((energy[b.id] ?? 100) - (matchYellows[b.id] ? 18 : 0)))[0];
    const freshIn =
      oppBench.find((p) => p.pos === tiredOut?.pos) ||
      oppBench.find((p) => p.pos2 === tiredOut?.pos) ||
      oppBench.find((p) => p.pos !== 'KL');
    if (tiredOut && freshIn) {
      oppXI = oppXI.map((p) => (p.id === tiredOut.id ? freshIn : p));
      oppBench = oppBench.filter((p) => p.id !== freshIn.id);
      energy[freshIn.id] = 100;
      aiSubsUsed += 1;
      newEvents.push({
        minute: nextMin,
        team: iAmHome ? 'away' : 'home',
        player: `${freshIn.name} ← ${tiredOut.name}`,
        pid: freshIn.id,
        kind: 'sub',
        commentary: `⇄ ${freshIn.name} ← ${tiredOut.name}`,
      });
    }
  }

  const hXI = iAmHome ? myXI : oppXI;
  const aXI = iAmHome ? oppXI : myXI;
  const hForm = iAmHome ? myForm : oppForm;
  const aForm = iAmHome ? oppForm : myForm;
  const hf = FORMATIONS[hForm] || FORMATIONS['4-2-3-1'];
  const af = FORMATIONS[aForm] || FORMATIONS['4-2-3-1'];
  const hs = STYLES[iAmHome ? myStyle : oppStyle];
  const as = STYLES[iAmHome ? oppStyle : myStyle];
  const hSt = iAmHome ? myStyle : oppStyle;
  const aSt = iAmHome ? oppStyle : myStyle;
  const hSp = iAmHome ? mySetPieces : oppSetPieces;
  const aSp = iAmHome ? oppSetPieces : mySetPieces;
  const hStaff = iAmHome ? myStaff : oppStaff;
  const aStaff = iAmHome ? oppStaff : myStaff;
  const hBonus = (hStaff?.assistant?.stars || 0) * 0.25 + (hXI.some((p) => p.pos === 'KL') ? (hStaff?.gk?.stars || 0) * 0.12 : 0);
  const aBonus = (aStaff?.assistant?.stars || 0) * 0.25 + (aXI.some((p) => p.pos === 'KL') ? (aStaff?.gk?.stars || 0) * 0.12 : 0);
  const hPressMod = iAmHome ? myPMod : PRESS_MOD['Dengeli'];
  const aPressMod = !iAmHome ? myPMod : PRESS_MOD['Dengeli'];

  const hPwr = livePower(hXI, energy, hForm, hSp, hBonus, iAmHome ? myFallbackRating : oppFallbackRating);
  const aPwr = livePower(aXI, energy, aForm, aSp, aBonus, iAmHome ? oppFallbackRating : myFallbackRating);

  const phys = physicalDuelFactor(hXI, aXI, hSt, aSt);
  const diff = (hPwr - aPwr) / 12;
  const hTempoA = iAmHome ? tempoAtkMod : tempoConcMod;
  const aTempoA = iAmHome ? tempoConcMod : tempoAtkMod;
  const hTempoC = iAmHome ? tempoConcMod : tempoAtkMod;
  const aTempoC = iAmHome ? tempoAtkMod : tempoConcMod;

  const lh = (neutral ? 1.3 : 1.45) * Math.exp(diff * 0.5) * hf.atk * hs.atk * hPressMod.atk * hTempoA * af.conc * as.conc * aPressMod.conc * aTempoC * phys.hMult * wxGoal * crowd * (iAmHome ? oppDefMod.conc : myDefMod.conc);
  const la = (neutral ? 1.3 : 1.15) * Math.exp(-diff * 0.5) * af.atk * as.atk * aPressMod.atk * aTempoA * hf.conc * hs.conc * hPressMod.conc * hTempoC * phys.aMult * wxGoal * (2 - crowd) * (iAmHome ? myDefMod.conc : oppDefMod.conc);

  let hg = st.hg;
  let ag = st.ag;
  const stats: MatchStats = { ...st.stats };
  const shotLog: SimState['shotLog'] = { ...st.shotLog };
  const ensureShot = (pid: string) => {
    if (!shotLog[pid]) shotLog[pid] = { shots: 0, onTarget: 0, goals: 0, assists: 0, yellows: 0, reds: 0 };
  };

  const possBias = clamp(50 + (hPwr - aPwr) * 1.1 + (hSt === 'Tiki Taka' ? 5 : 0) - (aSt === 'Tiki Taka' ? 5 : 0), 32, 68);
  stats.possHome = Math.round(stats.possHome * 0.96 + possBias * 0.04);

  stats.passesHome += rnd(4, 8) + (hSt === 'Tiki Taka' ? 3 : 0);
  stats.passesAway += rnd(4, 8) + (aSt === 'Tiki Taka' ? 3 : 0);
  const targetAccH = clamp(76 + (hPwr - 65) * 0.45 + (hSt === 'Tiki Taka' ? 7 : hSt === 'Uzun Top' ? -5 : 0) + wxPass, 62, 93);
  const targetAccA = clamp(76 + (aPwr - 65) * 0.45 + (aSt === 'Tiki Taka' ? 7 : aSt === 'Uzun Top' ? -5 : 0) + wxPass, 62, 93);
  stats.passAccHome = Math.round(stats.passAccHome * 0.9 + targetAccH * 0.1);
  stats.passAccAway = Math.round(stats.passAccAway * 0.9 + targetAccA * 0.1);

  let attackBarHome = st.attackBarHome;
  let activeAttackSide: 'home' | 'away' | null = null;

  if (Math.random() < 0.065) {
    if (Math.random() < 0.52) stats.cornersHome += 1;
    else stats.cornersAway += 1;
  }

  const pushNote = (text: string, isH: boolean) =>
    newEvents.push({ minute: nextMin, team: isH ? 'home' : 'away', player: '', pid: '', kind: 'note', commentary: text });
  const varReasons = lang === 'tr' ? ['ofsayt', 'hücumda faul', 'elle oynama'] : ['offside', 'foul in the build-up', 'handball'];
  const varGoing = (isH: boolean) =>
    pushNote(L('🖥️ Hakem VAR monitörüne çağrıldı… inceleme sürüyor!', '🖥️ The referee is called to the VAR monitor… review under way!'), isH);

  type GoalPick = { scorer: Player; goalKind: GoalKind; a: Player | null; own?: boolean };
  const pickGoal = (isH: boolean): GoalPick | null => {
    const xi = isH ? hXI : aXI;
    if (!xi.length) return null;
    if (Math.random() < 0.035) {
      const og = pickOwnGoalPlayer(isH ? aXI : hXI);
      if (og) return { scorer: og, goalKind: 'normal' as GoalKind, a: null, own: true };
    }
    const sp = isH ? hSp : aSp;
    const sty = isH ? hSt : aSt;
    const { scorer, goalKind } = pickScorerWithOrderedSetPiece(xi, aerialEdge(xi, isH ? aXI : hXI, sty), sty, sp);
    const a = pickAssisterWithOrderedCorner(xi, scorer.id, goalKind, sp);
    return { scorer, goalKind, a };
  };
  const applyGoal = (isH: boolean, pk: GoalPick | null) => {
    if (isH) { hg += 1; stats.shotsHome += 1; stats.onTargetHome += 1; attackBarHome = clamp(attackBarHome + 16, 12, 88); activeAttackSide = 'home'; }
    else { ag += 1; stats.shotsAway += 1; stats.onTargetAway += 1; attackBarHome = clamp(attackBarHome - 16, 12, 88); activeAttackSide = 'away'; }
    if (!pk) return;
    if (pk.own) {
      newEvents.push(ownGoalEvent(nextMin, isH ? 'home' : 'away', pk.scorer, L(`🔴 Kendi kalesine! ${pk.scorer.name} topu ağlara gönderdi (K.K).`, `🔴 Own goal! ${pk.scorer.name} puts it into his own net (O.G.).`)));
      return;
    }
    ensureShot(pk.scorer.id);
    shotLog[pk.scorer.id].shots += 1;
    shotLog[pk.scorer.id].onTarget += 1;
    shotLog[pk.scorer.id].goals += 1;
    if (pk.a) { ensureShot(pk.a.id); shotLog[pk.a.id].assists += 1; }
    newEvents.push(formatGoalEvent(nextMin, isH ? 'home' : 'away', '', pk.scorer, pk.goalKind, pk.a));
  };
  const naturalGoal = (isH: boolean) => {
    const pk = pickGoal(isH);
    if (Math.random() < 0.15) {
      varGoing(isH);
      if (Math.random() < 0.6) {
        if (isH) { stats.shotsHome += 1; stats.onTargetHome += 1; } else { stats.shotsAway += 1; stats.onTargetAway += 1; }
        const reason = varReasons[Math.floor(Math.random() * varReasons.length)];
        pushNote(L(`❌ VAR kararı: ${pk && !pk.own ? pk.scorer.name + ' golü' : 'Gol'} iptal! (${reason})`, `❌ VAR decision: ${pk && !pk.own ? pk.scorer.name + "'s goal" : 'The goal'} is disallowed! (${reason})`), isH);
        return;
      }
      applyGoal(isH, pk);
      pushNote(L('✅ VAR incelemesi bitti: gol geçerli!', '✅ VAR check complete: the goal stands!'), isH);
      return;
    }
    applyGoal(isH, pk);
  };

  const takePenalty = (isH: boolean, taker: Player) => {
    const pSuccess = clamp(0.76 + (taker.rating - 70) * 0.004, 0.6, 0.9);
    ensureShot(taker.id);
    if (Math.random() < pSuccess) {
      applyGoal(isH, { scorer: taker, goalKind: 'penalty', a: null });
    } else {
      shotLog[taker.id].shots += 1;
      if (isH) stats.shotsHome += 1; else stats.shotsAway += 1;
      const saved = Math.random() < 0.6;
      if (saved) { shotLog[taker.id].onTarget += 1; if (isH) stats.onTargetHome += 1; else stats.onTargetAway += 1; }
      pushNote(saved ? L(`🧤 Penaltı kurtarıldı! ${taker.name} gole çeviremedi.`, `🧤 Penalty saved! ${taker.name} fails to score.`) : L(`❌ ${taker.name} penaltıyı dışarı attı!`, `❌ ${taker.name} blazes the penalty wide!`), isH);
    }
  };

  if (Math.random() < clamp(lh / 90, 0.001, 0.14)) naturalGoal(true);
  if (Math.random() < clamp(la / 90, 0.001, 0.14)) naturalGoal(false);

  // Penaltı olayı (hakem eğilimi + savunma sertliği) ve VAR
  {
    const pPen = clamp(0.0045 * refPen * ((myDefMod.pen + oppDefMod.pen) / 2), 0, 0.02);
    if (Math.random() < pPen) {
      const foulByMe = Math.random() < myDefMod.pen / (myDefMod.pen + oppDefMod.pen);
      const awardedIsH = foulByMe ? !iAmHome : iAmHome;
      const awardedXI = awardedIsH ? hXI : aXI;
      const awardedSp = awardedIsH ? hSp : aSp;
      const takers = resolveOnPitchOrder(awardedSp.penalty || [], awardedXI, awardedXI);
      const taker = takers[0] || awardedXI.filter((x) => x.pos !== 'KL').sort((x, y) => y.rating - x.rating)[0];
      const given = Math.random() < 0.65;
      const varCheck = Math.random() < 0.15;
      if (taker) {
        if (given) {
          pushNote(L('🟦 Hakem penaltı noktasını gösterdi!', '🟦 The referee points to the spot!'), awardedIsH);
          if (varCheck) {
            varGoing(awardedIsH);
            if (Math.random() < 0.5) {
              pushNote(L('❌ VAR: temas yok, penaltı iptal! Oyun devam ediyor.', '❌ VAR: no contact, the penalty is overturned! Play on.'), awardedIsH);
            } else {
              pushNote(L('✅ VAR: penaltı kararı doğrulandı.', '✅ VAR: the penalty decision stands.'), awardedIsH);
              takePenalty(awardedIsH, taker);
            }
          } else {
            takePenalty(awardedIsH, taker);
          }
          if (Math.random() < 0.35) {
            const defXI = awardedIsH ? aXI : hXI;
            const dp = pickCardTarget(defXI.filter((x) => (matchYellows[x.id] || 0) < 1));
            if (dp) {
              ensureShot(dp.id);
              shotLog[dp.id].yellows += 1;
              matchYellows[dp.id] = (matchYellows[dp.id] || 0) + 1;
              newEvents.push({ minute: nextMin, team: awardedIsH ? 'away' : 'home', player: dp.name, pid: dp.id, kind: 'yellow', commentary: `🟨 ${dp.name}` });
            }
          }
        } else if (varCheck) {
          pushNote(L('🙅 Hakem devam dedi… ama VAR hakemi uyardı!', '🙅 The referee waves play on… but VAR calls him over!'), awardedIsH);
          varGoing(awardedIsH);
          pushNote(L('✅ VAR: penaltı! Hakem noktayı gösteriyor.', '✅ VAR: penalty! The referee points to the spot.'), awardedIsH);
          takePenalty(awardedIsH, taker);
        }
      }
    }
  }

  const cardMul = clamp(refCard * (myDefMod.card + oppDefMod.card) / 2, 0.4, 2.6);
  const redT = 0.0018 * cardMul;
  const yelT = redT + 0.0262 * cardMul;
  const cardSideIsH = () => (Math.random() < myDefMod.card / (myDefMod.card + oppDefMod.card) ? iAmHome : !iAmHome);
  const cardRoll = Math.random();
  if (cardRoll < redT) {
    const isH = cardSideIsH();
    const xi = isH ? hXI : aXI;
    const p = xi.length > 7 ? pickCardTarget(xi) : null;
    if (p) {
      ensureShot(p.id);
      shotLog[p.id].reds += 1;
      if ((isH && iAmHome) || (!isH && !iAmHome)) myXI = myXI.filter((x) => x.id !== p.id);
      else oppXI = oppXI.filter((x) => x.id !== p.id);
      newEvents.push({ minute: nextMin, team: isH ? 'home' : 'away', player: p.name, pid: p.id, kind: 'red', detail: 'direct', commentary: `🟥 ${p.name}` });
    }
  } else if (cardRoll < yelT) {
    const isH = cardSideIsH();
    const xi = isH ? hXI : aXI;
    const p = pickCardTarget(xi);
    if (p) {
      ensureShot(p.id);
      const prevY = matchYellows[p.id] || 0;
      if (prevY >= 1 && xi.length > 7) {
        shotLog[p.id].reds += 1;
        if ((isH && iAmHome) || (!isH && !iAmHome)) myXI = myXI.filter((x) => x.id !== p.id);
        else oppXI = oppXI.filter((x) => x.id !== p.id);
        newEvents.push({ minute: nextMin, team: isH ? 'home' : 'away', player: p.name, pid: p.id, kind: 'red', detail: 'second_yellow', commentary: `🟨🟥 ${p.name}` });
      } else {
        shotLog[p.id].yellows += 1;
        matchYellows[p.id] = prevY + 1;
        newEvents.push({ minute: nextMin, team: isH ? 'home' : 'away', player: p.name, pid: p.id, kind: 'yellow', commentary: `🟨 ${p.name}` });
      }
    }
  } else if (Math.random() < 0.052) {
    const isH = Math.random() < 0.5;
    const xi = isH ? hXI : aXI;
    if (xi.length) {
      const { scorer } = pickScorerWithOrderedSetPiece(xi, 0, undefined, isH ? hSp : aSp);
      ensureShot(scorer.id);
      shotLog[scorer.id].shots += 1;
      const hit = Math.random() < 0.44;
      if (hit) shotLog[scorer.id].onTarget += 1;
      const isBig = Math.random() < 0.34;
      if (isH) {
        stats.shotsHome += 1;
        if (hit) stats.onTargetHome += 1;
        if (isBig) stats.bigChanceHome += 1;
        attackBarHome = clamp(attackBarHome + 9, 12, 88);
        activeAttackSide = 'home';
      } else {
        stats.shotsAway += 1;
        if (hit) stats.onTargetAway += 1;
        if (isBig) stats.bigChanceAway += 1;
        attackBarHome = clamp(attackBarHome - 9, 12, 88);
        activeAttackSide = 'away';
      }
      newEvents.push({ minute: nextMin, team: isH ? 'home' : 'away', player: scorer.name, pid: scorer.id, kind: 'miss', commentary: buildMissCommentary('', scorer.name, isBig) });
      if (isBig && Math.random() < 0.15) {
        varGoing(isH);
        if (Math.random() < 0.5) {
          pushNote(L('✅ VAR: top çizgiyi geçmiş! Hakem golü veriyor!', '✅ VAR: the ball crossed the line! The referee awards the goal!'), isH);
          applyGoal(isH, { scorer, goalKind: 'normal', a: null });
        } else {
          pushNote(L('🚫 VAR: gol yok, karar değişmedi.', '🚫 VAR: no goal, the decision stands.'), isH);
        }
      }
    }
  } else if (Math.random() < 0.14) {
    const isH = Math.random() < (possBias / 100);
    const xi = isH ? hXI : aXI;
    if (xi.length) {
      const actor = pick(xi.filter((x) => x.pos !== 'KL').length ? xi.filter((x) => x.pos !== 'KL') : xi);
      const stSide = isH ? hSt : aSt;
      if (isH) { attackBarHome = clamp(attackBarHome + 6, 12, 88); activeAttackSide = 'home'; }
      else { attackBarHome = clamp(attackBarHome - 6, 12, 88); activeAttackSide = 'away'; }
      newEvents.push({ minute: nextMin, team: isH ? 'home' : 'away', player: actor.name, pid: actor.id, kind: 'attack', commentary: buildAttackCommentary('', actor.name, stSide) });
    }
  } else {
    const drift = (possBias - 50) * 0.14;
    attackBarHome = clamp(Math.round(attackBarHome + drift + (Math.random() * 6 - 3)), 15, 85);
  }

  const done = nextMin >= 90;
  const pens = done && knockout && (hg + aggBaseHome) === (ag + aggBaseAway)
    ? simulatePenalties(
        resolveOnPitchOrder(hSp.penalty || [], hXI, hXI),
        resolveOnPitchOrder(aSp.penalty || [], aXI, aXI)
      )
    : {};

  return {
    ...st,
    min: nextMin, hg, ag, myXI, oppXI, oppBench, aiSubsUsed, energy, matchYellows,
    events: newEvents.length ? [...st.events, ...newEvents] : st.events,
    ...pens, done, stats, shotLog, attackBarHome, activeAttackSide,
  };
}

function recordProfileMatch(p: ManagerProfile, myG: number, opG: number, repDelta: number): ManagerProfile {
  return {
    ...p,
    rep: clamp(p.rep + repDelta, 10, 100),
    played: p.played + 1,
    w: p.w + (myG > opG ? 1 : 0),
    d: p.d + (myG === opG ? 1 : 0),
    l: p.l + (myG < opG ? 1 : 0),
    gf: p.gf + myG,
    ga: p.ga + opG,
  };
}

// ---------- ARAYÜZ PARÇALARI ----------
const ARCHETYPE_TONE_COLOR: Record<'gold' | 'green' | 'orange' | 'blue', string> = {
  gold: '#FACC15', green: '#22C55E', orange: '#F59E0B', blue: '#38BDF8',
};

function ArchetypeBadge({ player, lang = 'tr' }: { player: Player; lang?: LangCode }) {
  const arch = getPlayerArchetype(player, lang);
  const color = ARCHETYPE_TONE_COLOR[arch.tone];
  return (
    <View style={{ alignSelf: 'flex-start', marginTop: 6, paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999, backgroundColor: C.chipBg, borderWidth: 1, borderColor: color }}>
      <Text style={{ color, fontSize: 11, fontWeight: '800', letterSpacing: 0.3 }}>{arch.label}</Text>
    </View>
  );
}

function Btn({ label, onPress, ghost, disabled, color }: { label: string; onPress: () => void; ghost?: boolean; disabled?: boolean; color?: string }) {
  return (
    <Pressable
      onPress={disabled ? undefined : onPress}
      style={[s.btn, ghost && s.btnGhost, color && !ghost ? { backgroundColor: color } : null, disabled && { opacity: 0.4 }]}
    >
      <Text style={[s.btnText, ghost && { color: C.text }]}>{label}</Text>
    </Pressable>
  );
}

function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[s.chip, on && s.chipOn]}>
      <Text style={[s.chipText, on && s.chipTextOn]}>{label}</Text>
    </Pressable>
  );
}

const surname = (n: string) => n.split(' ').slice(1).join(' ') || n;

function Pitch({ team, lang = 'tr' }: { team: Team; lang?: LangCode }) {
  const f = FORMATIONS[team.formation] || FORMATIONS['4-2-3-1'];
  const xi = lineup(team);
  const assigned = assignSlots(xi, team.formation);
  const activeCap = activeCaptainFor(team, xi);

  let cursor = 0;
  const visualRows = f.rows.map((row) => row.map(() => assigned[cursor++]));

  const badgeBg = (fit: SlotFit['fit']) => {
    if (fit === 'main') return C.accent;
    if (fit === 'sec') return C.sec;
    if (fit === 'out') return C.red;
    return C.line;
  };

  return (
    <View style={s.pitch}>
      {visualRows.map((row, rIdx) => (
        <View key={rIdx} style={s.pitchRow}>
          {row.map((cell, cIdx) => {
            const p = cell?.player;
            const slotPos = cell?.slotPos || 'MO';
            const fit = cell?.fit || 'empty';
            const score = p ? Math.round(Math.max(20, eff(p) - fitPenalty(p, slotPos))) : '--';
            const isCap = !!p && !!activeCap && p.id === activeCap.id;
            return (
              <View key={`${rIdx}-${cIdx}`} style={s.dot}>
                <Text style={[s.dotRating, { backgroundColor: badgeBg(fit), color: fit === 'empty' ? C.dim : '#0B1120' }]}>
                  {score}{isCap ? ' ©' : ''}
                </Text>
                <Text style={s.dotPos}>{tPos(lang, slotPos)}</Text>
                <Text style={s.dotName} numberOfLines={1}>{p ? surname(p.name) : '-'}</Text>
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

// ---------- CANLI MAÇ EKRANI ----------
function Live({ session, lang = 'tr', onComplete }: { session: LiveSession; lang?: LangCode; onComplete: (res: LiveResult) => void }) {
  const { myTeam, oppTeam, iAmHome, neutral, knockout, aggBaseHome = 0, aggBaseAway = 0, subtitle, badgeColor } = session;
  const homeName = iAmHome ? myTeam.name : oppTeam.name;
  const awayName = iAmHome ? oppTeam.name : myTeam.name;

  const [myStyle, setMyStyle] = useState<Style>(myTeam.style);
  const [myForm, setMyForm] = useState<string>(myTeam.formation);
  const [myPress, setMyPress] = useState<PressLevel>(myTeam.pressLevel || 'Dengeli');
  const [myDef, setMyDef] = useState<DefenseHardness>(myTeam.defHard || 'Orta');
  const md = session.matchDay;
  const [showTactics, setShowTactics] = useState<boolean>(false);
  const [paused, setPaused] = useState(false);
  const [showSubs, setShowSubs] = useState(false);
  const [outId, setOutId] = useState<string | null>(null);

  const [sim, setSim] = useState<SimState>(() => {
    const myXI = lineup(myTeam);
    const myXiSet = new Set(myXI.map((p) => p.id));
    const myBench = myTeam.players.filter((p) => isAvailable(p) && !myXiSet.has(p.id)).sort((a, b) => eff(b) - eff(a));
    const oppXI = lineup(oppTeam);
    const oppXiSet = new Set(oppXI.map((p) => p.id));
    const oppBench = oppTeam.players.filter((p) => isAvailable(p) && !oppXiSet.has(p.id)).sort((a, b) => eff(b) - eff(a));
    const energy: Record<string, number> = {};
    [...myXI, ...myBench, ...oppXI, ...oppBench].forEach((p) => { energy[p.id] = 100; });
    return {
      min: 0, hg: 0, ag: 0, myXI, myBench, oppXI, oppBench, energy,
      matchYellows: {}, events: [], subsUsed: 0, aiSubsUsed: 0,
      playedIds: myXI.map((p) => p.id), done: false,
      stats: {
        possHome: 50, shotsHome: 0, shotsAway: 0, onTargetHome: 0, onTargetAway: 0,
        cornersHome: 0, cornersAway: 0, passesHome: 0, passesAway: 0,
        passAccHome: 78, passAccAway: 78, bigChanceHome: 0, bigChanceAway: 0,
      },
      shotLog: {}, attackBarHome: 50, activeAttackSide: null,
    };
  });

  const stepOneMinute = (prev: SimState): SimState => {
    const next = advanceMinute(
      prev, myStyle, oppTeam.style, myForm, oppTeam.formation, myPress,
      myTeam.setPieces, oppTeam.setPieces, myTeam.staff, oppTeam.staff,
      iAmHome, neutral, knockout, aggBaseHome, aggBaseAway, myTeam.rating, oppTeam.rating, 'normal',
      lang, myDef, md?.oppDef || 'Orta', md
    );

    const enrichedEvents = next.events.map((ev, idx) => {
      if (idx < prev.events.length) return ev;
      const sideTeamName = ev.team === 'home' ? homeName : awayName;
      if (ev.kind === 'goal' && ev.detail !== 'own_goal') {
        const assistPl = ev.assistId ? [...next.myXI, ...next.oppXI].find((p) => p.id === ev.assistId) || null : null;
        const scorerPl = [...next.myXI, ...next.oppXI].find((p) => p.id === ev.pid) || ({
          id: ev.pid, name: ev.player, pos: 'ST' as Pos, rating: 75, age: 24, height: 182, weight: 76, foot: 'Sağ' as Foot,
          form: 7, morale: 80, inj: 0, val: 10, goals: 0, assists: 0, apps: 0, euGoals: 0, euAssists: 0, euApps: 0,
          cupGoals: 0, cupAssists: 0, cupApps: 0, cGoals: 0, cAssists: 0, cApps: 0, wage: 0.1, contract: 2, yellows: 0, reds: 0, susp: 0,
        } as Player);
        return { ...ev, commentary: buildGoalCommentary(sideTeamName, scorerPl, (ev.detail as GoalKind) || 'normal', assistPl, lang) };
      }
      if (ev.kind === 'attack') {
        const stSide = ev.team === (iAmHome ? 'home' : 'away') ? myStyle : oppTeam.style;
        return { ...ev, commentary: buildAttackCommentary(sideTeamName, ev.player, stSide, lang) };
      }
      if (ev.kind === 'miss') {
        const isBig = (ev.team === 'home' ? next.stats.bigChanceHome : next.stats.bigChanceAway) >
          (ev.team === 'home' ? prev.stats.bigChanceHome : prev.stats.bigChanceAway);
        return { ...ev, commentary: buildMissCommentary(sideTeamName, ev.player, isBig, lang) };
      }
      if (ev.kind === 'yellow') {
        return {
          ...ev,
          commentary: lang === 'tr'
            ? `🟨 SARI KART! ${ev.player} (${sideTeamName}) sert müdahalesi sonrası hakemden sarı kart gördü.`
            : `🟨 YELLOW CARD! ${ev.player} (${sideTeamName}) is booked for a late challenge.`,
        };
      }
      if (ev.kind === 'red') {
        return {
          ...ev,
          commentary: lang === 'tr'
            ? (ev.detail === 'second_yellow'
                ? `🟨🟥 KIRMIZI KART! ${ev.player} (${sideTeamName}) ikinci sarı karttan oyun dışı kaldı!`
                : `🟥 DİREKT KIRMIZI KART! ${ev.player} (${sideTeamName}) takımını eksik bıraktı!`)
            : `🟥 RED CARD! ${ev.player} (${sideTeamName}) is sent off!`,
        };
      }
      if (ev.kind === 'sub') {
        return {
          ...ev,
          commentary: lang === 'tr'
            ? `⇄ DEĞİŞİKLİK (${sideTeamName}): ${ev.player} oyuna dahil oldu.`
            : `⇄ SUBSTITUTION (${sideTeamName}): ${ev.player}.`,
        };
      }
      return ev;
    });
    if (next.min === 1 && prev.min === 0) {
      enrichedEvents.unshift({
        minute: 1, team: 'home', player: '', pid: '', kind: 'note',
        commentary: lang === 'tr'
          ? `🎙️ İlk düdük çaldı! ${homeName} - ${awayName} karşılaşması başladı!`
          : `🎙️ Kick-off! ${homeName} vs ${awayName} is underway!`,
      });
    } else if (next.min === 45 && prev.min < 45) {
      enrichedEvents.push({
        minute: 45, team: 'home', player: '', pid: '', kind: 'note',
        commentary: lang === 'tr'
          ? `🎙️ İlk yarı sona erdi! Devre arası skoru: ${homeName} ${next.hg} - ${next.ag} ${awayName}.`
          : `🎙️ Half-time! ${homeName} ${next.hg} - ${next.ag} ${awayName}.`,
      });
    } else if (next.min === 90 && prev.min < 90) {
      enrichedEvents.push({
        minute: 90, team: 'home', player: '', pid: '', kind: 'note',
        commentary: lang === 'tr'
          ? `🎙️ Son düdük geldi! Maç sonucu: ${homeName} ${next.hg} - ${next.ag} ${awayName}.`
          : `🎙️ Full-time! Final score: ${homeName} ${next.hg} - ${next.ag} ${awayName}.`,
      });
    }
    return { ...next, events: enrichedEvents };
  };

  useEffect(() => {
    if (sim.done || paused || showSubs || showTactics) return;
    const id = setTimeout(() => { setSim((prev) => stepOneMinute(prev)); }, 220);
    return () => clearTimeout(id);
  }, [sim.min, sim.done, paused, showSubs, showTactics, myStyle, myForm, myPress, myDef]);

  const skipToEnd = () => {
    setShowSubs(false); setShowTactics(false); setPaused(false);
    setSim((prev) => {
      let cur = prev;
      while (!cur.done) cur = stepOneMinute(cur);
      return cur;
    });
  };

  const makeSub = (inPlayer: Player) => {
    if (!outId || sim.subsUsed >= 5 || sim.done) return;
    const outPlayer = sim.myXI.find((p) => p.id === outId);
    if (!outPlayer) return;
    setSim((prev) => ({
      ...prev,
      myXI: prev.myXI.map((p) => (p.id === outPlayer.id ? inPlayer : p)),
      myBench: prev.myBench.filter((p) => p.id !== inPlayer.id),
      energy: { ...prev.energy, [inPlayer.id]: 100 },
      subsUsed: prev.subsUsed + 1,
      playedIds: prev.playedIds.includes(inPlayer.id) ? prev.playedIds : [...prev.playedIds, inPlayer.id],
      events: [
        ...prev.events,
        {
          minute: prev.min, team: iAmHome ? 'home' : 'away',
          player: `${inPlayer.name} ← ${outPlayer.name}`, pid: inPlayer.id, kind: 'sub',
          commentary: `⇄ (${myTeam.name}): ${inPlayer.name} ← ${outPlayer.name}`,
        },
      ],
    }));
    setOutId(null);
  };

  const computeRatings = (): { list: PlayerMatchRating[]; motm: PlayerMatchRating | null } => {
    const myG = iAmHome ? sim.hg : sim.ag;
    const opG = iAmHome ? sim.ag : sim.hg;
    const won = myG > opG;
    const lost = myG < opG;

    const list: PlayerMatchRating[] = [...sim.myXI, ...sim.oppXI]
      .map((p) => {
        const isMine = sim.myXI.some((x) => x.id === p.id);
        const lg = sim.shotLog[p.id] || { shots: 0, onTarget: 0, goals: 0, assists: 0, yellows: 0, reds: 0 };
        const sideMod = isMine ? (won ? 0.5 : lost ? -0.35 : 0) : (lost ? 0.5 : won ? -0.35 : 0);
        const rating = +clamp(
          6.4 + sideMod + lg.goals * 1.15 + lg.assists * 0.75 + lg.onTarget * 0.16 - lg.yellows * 0.25 - lg.reds * 1.15 + (Math.random() * 0.4 - 0.2),
          4.5, 9.9
        ).toFixed(1);
        return { pid: p.id, name: p.name, pos: p.pos, isMine, rating, goals: lg.goals, assists: lg.assists, yellows: lg.yellows, reds: lg.reds };
      })
      .sort((a, b) => b.rating - a.rating);
    return { list, motm: list[0] || null };
  };

  const label = (e: MatchEvent) => {
    if (e.commentary) return e.commentary;
    const side = e.team === 'home' ? homeName : awayName;
    if (e.kind === 'goal') return `GOL! ${e.player} (${side})${e.assist ? ` • ${e.assist}` : ''}`;
    if (e.kind === 'red') return `🟥 ${e.player} (${side})`;
    if (e.kind === 'yellow') return `🟨 ${e.player} (${side})`;
    if (e.kind === 'sub') return `⇄ ${e.player} (${side})`;
    return `${side}: ${e.player}`;
  };

  const accent = badgeColor || C.accent;
  const { list: ratingsList, motm } = computeRatings();
  const homeAttackPct = clamp(sim.attackBarHome, 12, 88);
  const awayAttackPct = 100 - homeAttackPct;
  const attackingTeamLabel =
    sim.activeAttackSide === 'home' ? `${homeName}` : sim.activeAttackSide === 'away' ? `${awayName}` : '⇄';

  return (
    <SafeAreaView style={s.root}>
      <View style={[s.card, { marginTop: 12, alignItems: 'center' }]}>
        <Text style={[s.dim, { color: accent, fontWeight: '700', marginBottom: 2 }]}>{subtitle}</Text>
        {md && (
          <Text style={[s.dim, { fontSize: 11, marginBottom: 2 }]} numberOfLines={2}>
            {md.weather.icon} {md.weather.temp}° • 👥 {md.attendance.toLocaleString()} (%{Math.round(md.attendancePct * 100)}) • 🧑‍⚖️ {md.referee.name} ({md.referee.avgYellow}🟨 • {md.referee.avgPen}🥅)
          </Text>
        )}
        <Text style={s.dim}>
          {sim.done ? 'FT' : paused || showSubs || showTactics ? `${sim.min}' (${trText(lang, 'livePause')})` : `${sim.min}'`}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 6, width: '100%' }}>
          <View style={{ flexShrink: 0 }}><TeamShield teamName={homeName} size={44} /></View>
          <Text style={[s.title, { flex: 1, fontSize: 15, textAlign: 'center' }]} numberOfLines={2}>{homeName} - {awayName}</Text>
          <View style={{ flexShrink: 0 }}><TeamShield teamName={awayName} size={44} /></View>
        </View>
        <Text style={{ color: accent, fontSize: 40, fontWeight: '800', marginTop: 2 }}>{sim.hg} - {sim.ag}</Text>
        {session.match.leg === 2 && (
          <Text style={[s.dim, { color: C.text, fontWeight: '700', marginTop: 2 }]}>
            Agg: {sim.hg + aggBaseHome} - {sim.ag + aggBaseAway}
          </Text>
        )}
        {sim.done && sim.penH !== undefined && sim.penA !== undefined && (
          <Text style={[s.text, { color: C.accent, fontWeight: '700', marginTop: 2 }]}>
            Pen: {sim.penH} - {sim.penA}
          </Text>
        )}

        <View style={{ width: '100%', marginTop: 10 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
            <Text style={[s.dim, { fontSize: 11, fontWeight: '800', color: sim.activeAttackSide === 'home' ? C.good : C.dim }]}>
              {homeName} %{homeAttackPct}
            </Text>
            <Text style={{ fontSize: 11, fontWeight: '800', color: sim.activeAttackSide ? C.accent : C.text }}>
              {attackingTeamLabel}
            </Text>
            <Text style={[s.dim, { fontSize: 11, fontWeight: '800', color: sim.activeAttackSide === 'away' ? C.good : C.dim }]}>
              %{awayAttackPct} {awayName}
            </Text>
          </View>
          <View style={{ height: 10, backgroundColor: C.bg, borderRadius: 6, overflow: 'hidden', flexDirection: 'row', borderWidth: 1, borderColor: C.line }}>
            <View style={{ width: `${homeAttackPct}%`, backgroundColor: sim.activeAttackSide === 'home' ? C.good : C.accent, height: '100%' }} />
            <View style={{ width: `${awayAttackPct}%`, backgroundColor: sim.activeAttackSide === 'away' ? C.good : C.sec, height: '100%' }} />
          </View>
        </View>
      </View>

      {!sim.done && (
        <View style={{ paddingHorizontal: 16, marginTop: 10 }}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable
              onPress={() => { setShowSubs(false); setShowTactics(false); setPaused((p) => !p); }}
              style={[s.miniGhost, { flex: 1, alignItems: 'center', paddingVertical: 9 }]}
            >
              <Text style={s.text}>{paused ? trText(lang, 'liveResume') : trText(lang, 'livePause')}</Text>
            </Pressable>
            <Pressable
              onPress={() => { setOutId(null); setShowTactics(false); setShowSubs((v) => !v); }}
              style={[s.mini, { flex: 1, alignItems: 'center', paddingVertical: 9, backgroundColor: showSubs ? C.good : C.accent }]}
            >
              <Text style={s.miniText}>{trText(lang, 'liveSubs')} ({sim.subsUsed}/5)</Text>
            </Pressable>
            <Pressable
              onPress={() => { setShowSubs(false); setShowTactics((v) => !v); }}
              style={[s.mini, { flex: 1, alignItems: 'center', paddingVertical: 9, backgroundColor: showTactics ? C.good : C.sec }]}
            >
              <Text style={s.miniText}>{trText(lang, 'liveTactics')}</Text>
            </Pressable>
          </View>

          {showTactics && (
            <View style={[s.card, { marginHorizontal: 0, marginTop: 10, backgroundColor: C.card }]}>
              <Text style={[s.title, { fontSize: 14, color: C.accent, marginBottom: 6 }]}>{trText(lang, 'secForm')}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
                <View style={s.chipWrap}>
                  {FORMATION_NAMES.map((f) => (
                    <Chip key={f} label={f} on={myForm === f} onPress={() => setMyForm(f)} />
                  ))}
                </View>
              </ScrollView>

              <Text style={[s.title, { fontSize: 14, color: C.sec, marginBottom: 6 }]}>{trText(lang, 'pressLabel')}</Text>
              <View style={[s.chipWrap, { marginBottom: 10 }]}>
                {(['Düşük', 'Dengeli', 'Yüksek'] as PressLevel[]).map((pr) => (
                  <Chip key={pr} label={tPress(lang, pr)} on={myPress === pr} onPress={() => setMyPress(pr)} />
                ))}
              </View>

              <Text style={[s.title, { fontSize: 14, color: C.warn, marginBottom: 6 }]}>{lang === 'tr' ? 'Savunma Sertliği' : 'Defensive Hardness'}</Text>
              <View style={[s.chipWrap, { marginBottom: 4 }]}>
                {DEFENSE_LEVELS.map((d) => (
                  <Chip key={d} label={tDefHard(lang, d)} on={myDef === d} onPress={() => setMyDef(d)} />
                ))}
              </View>
              <Text style={[s.dim, { fontSize: 11, marginBottom: 10 }]}>{tDefHardDesc(lang, myDef)}</Text>

              <Text style={[s.title, { fontSize: 14, color: C.good, marginBottom: 6 }]}>{trText(lang, 'secTactics')}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={s.chipWrap}>
                  {STYLE_NAMES.map((st) => (
                    <Chip key={st} label={tStyle(lang, st)} on={myStyle === st} onPress={() => setMyStyle(st)} />
                  ))}
                </View>
              </ScrollView>
            </View>
          )}
        </View>
      )}

      {showSubs && !sim.done ? (
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16 }}>
          <Text style={[s.title, { fontSize: 15, marginBottom: 6 }]}>XI ({sim.myXI.length})</Text>
          {sim.myXI.map((p) => {
            const en = Math.round(sim.energy[p.id] ?? 100);
            const selected = outId === p.id;
            return (
              <Pressable
                key={p.id}
                onPress={() => sim.subsUsed < 5 && setOutId(selected ? null : p.id)}
                style={[s.row, selected && { backgroundColor: C.card, borderWidth: 1, borderColor: C.accent }]}
              >
                <Text style={[s.cellN, s.dim, { width: 52, fontSize: 12 }]}>{tPos(lang, p.pos)}</Text>
                <Text style={[s.cellName, s.text]} numberOfLines={1}>{p.name}</Text>
                <Text style={[s.dim, { width: 46, textAlign: 'right', color: en < 60 ? C.warn : C.dim }]}>%{en}</Text>
                <Text style={[s.cell, s.text, { fontWeight: '700' }]}>{Math.round(liveEff(p, en))}</Text>
              </Pressable>
            );
          })}

          <Text style={[s.title, { fontSize: 15, marginTop: 14, marginBottom: 6 }]}>{trText(lang, 'liveBench')}</Text>
          {sim.myBench.map((p) => (
            <Pressable
              key={p.id}
              onPress={() => outId && makeSub(p)}
              style={[s.row, outId ? { backgroundColor: C.card, marginBottom: 4 } : null, !outId && { opacity: 0.6 }]}
            >
              <Text style={[s.cellN, { color: C.good, width: 52, fontSize: 12 }]}>{tPos(lang, p.pos)}</Text>
              <Text style={[s.cellName, s.text]} numberOfLines={1}>{p.name}</Text>
              <Text style={[s.dim, { width: 46, textAlign: 'right', color: C.good }]}>%100</Text>
              <Text style={[s.cell, s.text, { fontWeight: '700' }]}>{Math.round(eff(p))}</Text>
            </Pressable>
          ))}
        </ScrollView>
      ) : (
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16 }}>
          <View style={[s.card, { marginHorizontal: 0, marginBottom: 12, backgroundColor: C.card }]}>
            <View style={s.row}>
              <Text style={[s.dim, { flex: 1 }]}>{trText(lang, 'livePoss')}</Text>
              <Text style={[s.text, { fontWeight: '700', fontSize: 13 }]}>%{sim.stats.possHome} - %{100 - sim.stats.possHome}</Text>
            </View>
            <View style={s.row}>
              <Text style={[s.dim, { flex: 1 }]}>{trText(lang, 'liveShots')}</Text>
              <Text style={[s.text, { fontWeight: '700', fontSize: 13 }]}>
                {sim.stats.shotsHome} ({sim.stats.onTargetHome}) - {sim.stats.shotsAway} ({sim.stats.onTargetAway})
              </Text>
            </View>
            <View style={s.row}>
              <Text style={[s.dim, { flex: 1 }]}>{trText(lang, 'livePasses')}</Text>
              <Text style={[s.text, { fontWeight: '700', fontSize: 13 }]}>{sim.stats.passesHome} - {sim.stats.passesAway}</Text>
            </View>
            <View style={s.row}>
              <Text style={[s.dim, { flex: 1 }]}>{trText(lang, 'livePassAcc')}</Text>
              <Text style={[s.text, { fontWeight: '700', fontSize: 13 }]}>%{sim.stats.passAccHome} - %{sim.stats.passAccAway}</Text>
            </View>
            <View style={s.row}>
              <Text style={[s.dim, { flex: 1 }]}>{trText(lang, 'liveBigChances')}</Text>
              <Text style={[s.text, { fontWeight: '700', fontSize: 13 }]}>{sim.stats.bigChanceHome} - {sim.stats.bigChanceAway}</Text>
            </View>
            <View style={s.row}>
              <Text style={[s.dim, { flex: 1 }]}>{trText(lang, 'liveCorners')}</Text>
              <Text style={[s.text, { fontWeight: '700', fontSize: 13 }]}>{sim.stats.cornersHome} - {sim.stats.cornersAway}</Text>
            </View>
          </View>

          {sim.done && motm && (
            <View style={[s.card, { marginHorizontal: 0, marginBottom: 12, borderColor: '#FACC15' }]}>
              <Text style={[s.dim, { color: '#FACC15', fontWeight: '800' }]}>{trText(lang, 'liveMotm')}</Text>
              <Text style={[s.title, { fontSize: 16, marginTop: 2 }]}>
                {tPos(lang, motm.pos)} {motm.name} • {motm.rating}
              </Text>
              {ratingsList.slice(0, 5).map((r) => (
                <View key={r.pid} style={[s.row, { paddingVertical: 5 }]}>
                  <Text style={[s.cellName, s.text, { fontSize: 13 }]}>
                    {tPos(lang, r.pos)} {r.name} {r.goals > 0 ? `(${r.goals}G)` : ''} {r.assists > 0 ? `(${r.assists}A)` : ''}
                  </Text>
                  <Text style={[s.text, { fontWeight: '800', fontSize: 13, color: r.rating >= 7.5 ? C.good : C.text }]}>{r.rating}</Text>
                </View>
              ))}
            </View>
          )}

          {[...sim.events].reverse().map((e, i) => (
            <View key={i} style={s.row}>
              <Text style={[s.cellN, { width: 38, color: C.accent, fontWeight: '800' }]}>{e.minute}'</Text>
              <Text
                style={[
                  s.cellName,
                  e.kind === 'goal' ? { color: C.good, fontWeight: '800' }
                  : e.kind === 'red' ? { color: C.red, fontWeight: '800' }
                  : e.kind === 'yellow' ? { color: '#FACC15' }
                  : e.kind === 'miss' ? { color: C.warn }
                  : e.kind === 'note' ? { color: C.accent, fontWeight: '700' }
                  : s.text,
                ]}
              >
                {label(e)}
              </Text>
            </View>
          ))}
        </ScrollView>
      )}

      <View style={{ padding: 16, paddingTop: 6 }}>
        {!sim.done ? (
          <Btn ghost label={trText(lang, 'liveSkip')} onPress={skipToEnd} />
        ) : (
          <Btn
            label={trText(lang, 'liveContinue')}
            onPress={() =>
              onComplete({
                hg: sim.hg, ag: sim.ag, events: sim.events, penH: sim.penH, penA: sim.penA,
                playedIds: sim.playedIds, finalFormation: myForm, stats: sim.stats, playerRatings: ratingsList, motm,
              })
            }
          />
        )}
      </View>
    </SafeAreaView>
  );
    }
      type Tab =
  | 'ana'
  | 'lig'
  | 'avrupa'
  | 'ulusal'
  | 'dizilis'
  | 'kadro'
  | 'yonetim'
  | 'ekip'
  | 'altyapi'
  | 'transfer'
  | 'fikstur'
  | 'veribankasi'
  | 'kariyer'
  | 'haber';

// ---------- ANA UYGULAMA ----------
function Home() {
  const [lang, setLang] = useState<LangCode>('tr');
  const [careerIdentity, setCareerIdentity] = useState<CareerProfileIdentity>(DEFAULT_CAREER_IDENTITY);
  const [g, setG] = useState<Game>(EMPTY);
  const [screen, setScreen] = useState<'lang' | 'theme' | 'profile' | 'menu' | 'play'>('lang');
  const [themeMode, setThemeMode] = useState<ThemeMode>('dark');
  const [squadSync, setSquadSync] = useState(false);
  const [activeSlot, setActiveSlot] = useState<number | null>(null);
  const [slots, setSlots] = useState<(SlotSummary | null)[]>(() => Array<SlotSummary | null>(SLOT_COUNT).fill(null));
  const [confirmDel, setConfirmDel] = useState<number | null>(null);
  const [saveToast, setSaveToast] = useState('');
  const [newspaper, setNewspaper] = useState<NewspaperIssue | null>(null);
  const [queuedLive, setQueuedLive] = useState<LiveSession | null>(null);

  const [pendingSelect, setPendingSelect] = useState<{ leagueId: string; index: number; name: string; rating: number } | null>(null);
  const [showPendingSquad, setShowPendingSquad] = useState<boolean>(false);
  const [showExpect, setShowExpect] = useState<boolean>(false);

  const [loaded, setLoaded] = useState(false);
  const [introDone, setIntroDone] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setIntroDone(true), INTRO_MIN_MS);
    return () => clearTimeout(t);
  }, []);
  const [tab, setTab] = useState<Tab>('ana');
  const [leagueSection, setLeagueSection] = useState<LeagueSection>('tablo');
  const [leagueFixCenter, setLeagueFixCenter] = useState<number | null>(null);
  const [euroSection, setEuroSection] = useState<EuroSection>('kupa');
  const [euroFixCenter, setEuroFixCenter] = useState<number | null>(null);
  const [cupSection, setCupSection] = useState<CupSection>('kupa');
  const [planSection, setPlanSection] = useState<GamePlanSection>('formasyon');
  const [hint, setHint] = useState('');
  const [msg, setMsg] = useState('');
  const [live, setLive] = useState<LiveSession | null>(null);
  const [mpos, setMpos] = useState<Pos | 'ALL'>('ALL');
  const [marketMode, setMarketMode] = useState<MarketMode>('all');
  const [allVisibleLimit, setAllVisibleLimit] = useState<number>(50);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [debouncedSearch, setDebouncedSearch] = useState<string>('');
  const [planDetailId, setPlanDetailId] = useState<string | null>(null);
  const [coachModal, setCoachModal] = useState<StaffCoach | null>(null);

  useEffect(() => {
    const id = setTimeout(() => setDebouncedSearch(searchQuery), 220);
    return () => clearTimeout(id);
  }, [searchQuery]);
  const [minRatingFilter, setMinRatingFilter] = useState<number>(0);
  const [youthOnlyFilter, setYouthOnlyFilter] = useState<boolean>(false);
  const [minPotFilter, setMinPotFilter] = useState<number>(0);
  const [ageGroupFilter, setAgeGroupFilter] = useState<AgeFilter>('ALL');
  const [footFilter, setFootFilter] = useState<Foot | 'ALL'>('ALL');
  const [sortBy, setSortBy] = useState<SortMode>('rating');
  const [detailId, setDetailId] = useState<string | null>(null);
  const [activeSetPieceRole, setActiveSetPieceRole] = useState<SetPieceRole>('captain');

  const [renewal, setRenewal] = useState<{ grade: SeasonGrade; pos: number; summary: string; trust: number; promoted?: boolean } | null>(null);
  const [leaveView, setLeaveView] = useState<boolean>(false);
  const [inspectTeamId, setInspectTeamId] = useState<string | null>(null);
  const [openFixKeys, setOpenFixKeys] = useState<Record<string, boolean>>({});
  const [analysisTeamId, setAnalysisTeamId] = useState<string | null>(null);
  const [offerModal, setOfferModal] = useState<{ teamId: string; teamName: string; player: Player } | null>(null);
  const [offerAmount, setOfferAmount] = useState<number>(0);
  const [offerFeedback, setOfferFeedback] = useState<string>('');

  const mainScrollRef = useRef<ScrollView | null>(null);
  const searchBoxRef = useRef<View | null>(null);

  const focusSearchInput = () => {
    setTimeout(() => {
      if (searchBoxRef.current && mainScrollRef.current) {
        searchBoxRef.current.measureLayout(
          mainScrollRef.current as any,
          (_x, y) => {
            mainScrollRef.current?.scrollTo({ y: Math.max(0, y - 16), animated: true });
          },
          () => {}
        );
      }
    }, 100);
  };

  const loadSlotSummaries = async () => {
    try {
      const savedTheme = await AsyncStorage.getItem(THEME_STORAGE_KEY);
      if (savedTheme === 'light' || savedTheme === 'dark') {
        applyTheme(savedTheme);
        setThemeMode(savedTheme);
      } else {
        applyTheme('dark');
      }

      let setupLangOk = false;
      let setupProfileOk = false;
      const savedLang = await AsyncStorage.getItem(LANG_STORAGE_KEY);
      if (savedLang) {
        const normalizedLang = savedLang === 'pt_br' ? 'pt' : savedLang === 'es_ar' ? 'es' : savedLang;
        if (LANGUAGES.some((l) => l.code === normalizedLang)) {
          setLang(normalizedLang as LangCode);
          setupLangOk = true;
        }
      }

      const savedProfile = await AsyncStorage.getItem(PROFILE_STORAGE_KEY);
      if (savedProfile) {
        try {
          const parsedProf = JSON.parse(savedProfile);
          if (parsedProf && typeof parsedProf === 'object') {
            setupProfileOk = true;
            setCareerIdentity({
              firstName: typeof parsedProf.firstName === 'string' ? parsedProf.firstName : '',
              lastName: typeof parsedProf.lastName === 'string' ? parsedProf.lastName : '',
              age: typeof parsedProf.age === 'number' && parsedProf.age >= 18 && parsedProf.age <= 75 ? parsedProf.age : 35,
              nationality: typeof parsedProf.nationality === 'string' && parsedProf.nationality.trim() ? parsedProf.nationality : 'Türkiye',
            });
          }
        } catch (e) {}
      }

      const next: (SlotSummary | null)[] = Array<SlotSummary | null>(SLOT_COUNT).fill(null);
      // Önce küçük özet anahtarlarından okunur (tüm kaydı yükleyip çözmek yavaş ve büyük kayıtlarda hataya açık).
      let sumPairs: readonly [string, string | null][] = [];
      try {
        sumPairs = await AsyncStorage.multiGet(SLOT_KEYS.map((k) => `${k}-sum`));
      } catch (e) {}
      sumPairs.forEach(([, val], idx) => {
        if (!val) return;
        try {
          const parsed = JSON.parse(val);
          if (parsed && typeof parsed.teamName === 'string') next[idx] = parsed as SlotSummary;
        } catch (e) {}
      });
      // Özeti olmayan (eski sürümden kalma) kayıtlar tam okunup özetlenir ve özet anahtarı yazılır.
      for (let idx = 0; idx < SLOT_COUNT; idx++) {
        if (next[idx]) continue;
        try {
          const raw = await slotRead(idx);
          if (!raw) continue;
          const summary = summarizeGame(idx, hydrateGame(JSON.parse(raw)));
          if (summary) {
            next[idx] = summary;
            try { await AsyncStorage.setItem(`${SLOT_KEYS[idx]}-sum`, JSON.stringify(summary)); } catch (e) {}
          }
        } catch (e) {}
      }

      if (next.every((x) => !x)) {
        const legacy = await AsyncStorage.getItem(LEGACY_KEY);
        if (legacy) {
          try {
            const parsed = hydrateGame(JSON.parse(legacy));
            const summary = summarizeGame(0, parsed);
            if (summary) {
              await AsyncStorage.setItem(SLOT_KEYS[0], legacy);
              await AsyncStorage.removeItem(LEGACY_KEY);
              next[0] = summary;
            }
          } catch (e) {}
        }
      }
      setSlots(next);
      // İlk kurulum (dil + tema + menajer profili) bir kez tamamlandıysa açılışta doğrudan kayıt slotları gelir.
      if (setupLangOk && setupProfileOk) setScreen('menu');
    } catch (e) {}
  };

  useEffect(() => {
    loadSlotSummaries().finally(() => setLoaded(true));
  }, []);

  const chooseLanguage = async (code: LangCode) => {
    setLang(code);
    try {
      await AsyncStorage.setItem(LANG_STORAGE_KEY, code);
    } catch (e) {}
    setScreen('theme');
  };

  const chooseTheme = async (mode: ThemeMode) => {
    applyTheme(mode);
    setThemeMode(mode);
    try {
      await AsyncStorage.setItem(THEME_STORAGE_KEY, mode);
    } catch (e) {}
  };

  const confirmCareerProfile = async () => {
    const cleaned: CareerProfileIdentity = {
      firstName: careerIdentity.firstName.trim(),
      lastName: careerIdentity.lastName.trim(),
      age: clamp(careerIdentity.age || 35, 18, 75),
      nationality: careerIdentity.nationality.trim() || 'Türkiye',
    };
    setCareerIdentity(cleaned);
    try {
      await AsyncStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(cleaned));
    } catch (e) {}
    setScreen('menu');
  };

  const lastSavedGameRef = useRef<Game | null>(null);

  const saveToSlot = async (slot: number, gameData: Game) => {
    if (!gameData.teamId) return;
    lastSavedGameRef.current = gameData;
    let json = '';
    let summary: SlotSummary | null = null;
    try {
      const data = slimGame(gameData);
      json = JSON.stringify(data);
      summary = summarizeGame(slot, gameData);
    } catch (e) {
      return;
    }
    let saved = false;
    try {
      await slotWrite(slot, json, summary);
      saved = true;
    } catch (e) {
      // Depolama dolduysa kadro önbelleğini silip kaydı tekrar dene.
      try {
        await AsyncStorage.removeItem(SQUADS_CACHE_KEY);
        await slotWrite(slot, json, summary);
        saved = true;
      } catch (e2) {}
    }
    if (saved) {
      setSlots((prev) => prev.map((x, i) => (i === slot ? summary : x)));
    } else {
      setSaveToast(lang === 'tr' ? '⚠ Kayıt başarısız (depolama dolu)' : '⚠ Save failed (storage full)');
      setTimeout(() => setSaveToast(''), 3500);
    }
  };

  useEffect(() => {
    if (!loaded || screen !== 'play' || activeSlot === null || !g.teamId || live) return;
    const id = setTimeout(() => {
      saveToSlot(activeSlot, g);
    }, 4000);
    return () => clearTimeout(id);
  }, [g, loaded, screen, activeSlot, live]);

  // Uygulama arka plana alınırken bekleyen değişiklikler hemen kaydedilir.
  const gLatestRef = useRef<Game>(g);
  gLatestRef.current = g;
  const slotLatestRef = useRef<number | null>(activeSlot);
  slotLatestRef.current = activeSlot;
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => {
      const cur = gLatestRef.current;
      const sl = slotLatestRef.current;
      if ((st === 'background' || st === 'inactive') && sl !== null && cur.teamId && lastSavedGameRef.current !== cur) {
        saveToSlot(sl, cur);
      }
    });
    return () => sub.remove();
  }, []);

  const openNewInSlot = async (slot: number) => {
    setSquadSync(true);
    try {
      await ensureRemoteSquads(20000);
    } catch (e) {}
    setSquadSync(false);
    setConfirmDel(null);
    setPendingSelect(null);
    setShowPendingSquad(false);
    setActiveSlot(slot);
    setG(EMPTY);
    setLive(null);
    setQueuedLive(null);
    setNewspaper(null);
    setDetailId(null);
    setInspectTeamId(null);
    setAnalysisTeamId(null);
    setOfferModal(null);
    setSearchQuery('');
    setAllVisibleLimit(50);
    setTab('lig');
    setLeagueSection('tablo'); setLeagueFixCenter(null);
    setEuroSection('kupa'); setEuroFixCenter(null);
    setCupSection('kupa');
    setPlanSection('formasyon');
    setHint('');
    setMsg('');
    setScreen('play');
  };

  const loadSlot = async (slot: number) => {
    setConfirmDel(null);
    setPendingSelect(null);
    setShowPendingSquad(false);
    try {
      if (slotIsBusy(slot)) await SLOT_WRITE_QUEUE;
      const raw = await slotRead(slot);
      if (!raw) return;
      const restored = hydrateGame(JSON.parse(raw));
      if (restored.profile?.identity) {
        setCareerIdentity(restored.profile.identity);
      }
      setActiveSlot(slot);
      setG(restored);
      setLive(null);
      setQueuedLive(null);
      setNewspaper(null);
      setDetailId(null);
      setInspectTeamId(null);
      setAnalysisTeamId(null);
      setOfferModal(null);
      setSearchQuery('');
      setAllVisibleLimit(50);
      setTab('ana');
      setLeagueSection('tablo'); setLeagueFixCenter(null);
      setEuroSection('kupa'); setEuroFixCenter(null);
      setCupSection('kupa');
      setPlanSection('formasyon');
      setHint('');
      setMsg('');
      setScreen('play');
    } catch (e) {}
  };

  const deleteSlot = async (slot: number) => {
    try {
      await slotRemove(slot);
      setSlots((prev) => prev.map((x, i) => (i === slot ? null : x)));
      setConfirmDel(null);
    } catch (e) {}
  };

  const goMainMenu = () => {
    // Menüye ANINDA geçilir; kayıt (sıkıştırma dahil) ekran değiştikten sonra arka planda yapılır.
    const slotToSave = activeSlot;
    const gameToSave = g;
    setPendingSelect(null);
    setShowPendingSquad(false);
    setLive(null);
    setQueuedLive(null);
    setNewspaper(null);
    setDetailId(null);
    setInspectTeamId(null);
    setAnalysisTeamId(null);
    setOfferModal(null);
    setHint('');
    setMsg('');
    setSaveToast('');
    setScreen('menu');
    if (slotToSave !== null && gameToSave.teamId && lastSavedGameRef.current !== gameToSave) {
      setTimeout(() => { saveToSlot(slotToSave, gameToSave); }, 150);
    }
  };

  const manualSave = async () => {
    if (activeSlot === null || !g.teamId) return;
    await saveToSlot(activeSlot, g);
    setSaveToast(`${trText(lang, 'slotWord')} ${activeSlot + 1} ✓`);
    setTimeout(() => setSaveToast(''), 1800);
  };

  const startGame = (
    leagueId: string,
    index: number,
    carryQuotas?: Record<string, QuotaEntry>,
    carryPoints?: Record<string, number>,
    carryCareer?: { profile: ManagerProfile; season: number; intlCycle: IntlCycleState; history: string[]; seasonCoeffHistory?: Record<number, Record<string, number>>; seedOverrides?: Record<string, TeamSeed[]>; keepTeam?: Team; noEuro?: boolean; news?: string[] }
  ) => {
    setMsg('');
    setPendingSelect(null);
    setShowPendingSquad(false);
    try {
      const league = LEAGUES.find((l) => l.id === leagueId) || LEAGUES[0];
      if (!league || !Array.isArray(league.teams) || league.teams.length === 0) {
        setMsg('League not found.');
        return;
      }

      const startSeason = carryCareer ? carryCareer.season : 1;
      const coeffHist = carryCareer?.seasonCoeffHistory ? { ...carryCareer.seasonCoeffHistory } : {};
      const quotas = carryQuotas
        ? { ...carryQuotas }
        : startSeason === 1
          ? season1LeagueQuotas()
          : computeNextSeasonQuotas(startSeason, coeffHist, defaultLeagueQuotas());
      const points = carryPoints ? { ...carryPoints } : emptyCountryPoints();

      const built = buildAllWorldTeams(league, index, carryCareer?.seedOverrides, lang);
      const myId = built.myId;
      let teams = built.teams;
      let allWorldTeams = built.allWorldTeams;
      let myTeam = teams.find((x) => x.id === myId) || teams[0];
      if (carryCareer?.keepTeam && myTeam) {
        const kept: Team = { ...carryCareer.keepTeam, id: myTeam.id, boardGoal: myTeam.boardGoal };
        teams = teams.map((x) => (x.id === kept.id ? kept : x));
        allWorldTeams = allWorldTeams.map((x) => (x.id === kept.id ? kept : x));
        myTeam = kept;
      }
      if (!myTeam) {
        setMsg('Team not found.');
        return;
      }

      const q = quotas[league.id] ?? { ucl: league.ucl, uel: league.uel, uecl: league.uecl };
      const isSeason1 = startSeason === 1;
      const startCup: CupType | null = carryCareer?.noEuro
        ? null
        : isSeason1
          ? fixedSeason1CupForTeam(myTeam.name)
          : cupForRank(q, expectedRank(teams, myTeam.id));

      let euro: EuroState | null = null;
      if (startCup) {
        try {
          euro = createEuro(startCup, league.id, myTeam.id, isSeason1, myTeam.name);
        } catch {
          euro = null;
        }
      }

      const pool = Array.isArray(league.secondDiv) ? [...league.secondDiv] : [];
      let cup: DomesticCupState | null = null;
      try {
        cup = createDomesticCup(league, teams, countryCupPool(league, carryCareer?.seedOverrides, allWorldTeams), myTeam.id);
      } catch {
        cup = null;
      }

      const youthStars = myTeam.staff?.youth?.stars || 0;
      const youth = generateInitialAcademySquad(1, myTeam.rating, youthStars);

      const profile: ManagerProfile = carryCareer
        ? {
            ...carryCareer.profile,
            identity: carryCareer.profile.identity || careerIdentity,
            clubs: carryCareer.profile.clubs.includes(myTeam.name)
              ? carryCareer.profile.clubs
              : [...carryCareer.profile.clubs, myTeam.name],
          }
        : {
            ...EMPTY_PROFILE,
            identity: careerIdentity,
            rep: 64,
            stars: 2.5,
            clubs: [myTeam.name],
          };

      const worldTeamsPool = [
        ...allWorldTeams,
        ...(euro?.rivals || []),
        ...(cup?.extraTeams || []),
      ];

      const leagueLabel = tLeagueName(lang, league);
      const cupLabel = tLeagueCupName(lang, league);
      const managerFullName = `${profile.identity?.firstName || ''} ${profile.identity?.lastName || ''}`.trim();
      const managerName = managerFullName;
      const news = [
        ...(carryCareer?.news || []),
        managerFullName ? `${managerFullName} • ${tNews(lang, 'appointed', { team: myTeam.name, league: leagueLabel })}` : tNews(lang, 'appointed', { team: myTeam.name, league: leagueLabel }),
        startCup ? `${tCupName(lang, startCup)}!` : cupLabel,
      ];

      const generatedMatches = generateFixtures(teams.map((x) => x.id));

      const freshGame: Game = {
        ...EMPTY,
        leagueId: league.id,
        teamId: myTeam.id,
        teams,
        worldTeams: worldTeamsPool,
        worldLeagues: createInitialWorldLeagues(worldTeamsPool, league.id, carryCareer?.seedOverrides),
        retiredRegens: [],
        pool,
        euro,
        cup,
        academy: { level: 1, youth, trainedWeek: -1, pendingAge20: [] },
        intlCycle: carryCareer ? { ...carryCareer.intlCycle, playedBreakWeeks: [] } : createInitialIntlCycle(startSeason),
        profile,
        offers: [],
        futureTransfers: [],
        jobOffers: [],
        countryPoints: points,
        seasonCoeffHistory: coeffHist,
        leagueQuotas: quotas,
        season: startSeason,
        matches: generatedMatches,
        clubSaleList: genClubSaleList(uniqTeamsByName(worldTeamsPool), myTeam.id),
        clubLoanList: genClubLoanList(uniqTeamsByName(worldTeamsPool), myTeam.id),
        freeAgents: genFreeAgents(),
        coachMarket: genCoachMarket(),
        phase: 'summer',
        breakWeeks: 2,
        usedBoardRequestsWindow: `s${startSeason}-summer`,
        usedBoardRequests: {},
        history: carryCareer ? carryCareer.history : [],
        news,
        savedAt: Date.now(),
      };

      const oppMoves = simulateOpponentTransfers(freshGame, 4);
      freshGame.news = [...oppMoves, ...freshGame.news].slice(0, 60);

      setG(freshGame);
      if (!carryCareer) {
        try {
          setNewspaper(buildAppointmentNewspaper({
            lang, club: myTeam.name, country: league.country, leagueName: tLeagueName(lang, league), managerName,
            teamStars: teamStarRating(myTeam.rating), mgrStars: computeManagerStars(profile), season: startSeason,
          }));
        } catch (e) {}
      }
      setAllVisibleLimit(50);
      setTab('ana');
      setLeagueSection('tablo'); setLeagueFixCenter(null);
      setPlanSection('formasyon');
      setHint('');
      if (activeSlot !== null) {
        void saveToSlot(activeSlot, freshGame);
      }
    } catch (err: any) {
      setMsg(`${err?.message || String(err)}`);
    }
  };

  const updateMe = (patch: Partial<Team>) =>
    setG((prev) => ({
      ...prev,
      teams: prev.teams.map((x) => (x.id === prev.teamId ? { ...x, ...patch } : x)),
    }));

  const applyAgreedFutureTransfers = (
    currentGame: Game,
    windowKind: 'summer' | 'winter'
  ): { game: Game; addedNames: string[] } => {
    const meNow = currentGame.teams.find((x) => x.id === currentGame.teamId);
    if (!meNow || !currentGame.futureTransfers.length) return { game: currentGame, addedNames: [] };

    const addedNames: string[] = [];
    let budget = meNow.budget;
    let myPlayers = [...meNow.players];
    const remaining: FutureTransfer[] = [];
    const updatedTeams = currentGame.teams.map((tm) => ({ ...tm, players: [...tm.players] }));

    for (const ft of currentGame.futureTransfers) {
      if (myPlayers.length >= 35 || budget < ft.fee) {
        remaining.push(ft);
        continue;
      }
      budget = +(budget - ft.fee).toFixed(1);
      const joinedPlayer: Player = {
        ...ft.player,
        id: `fut-${uid()}`,
        morale: 82,
        contract: Math.max(2, ft.player.contract),
        forSale: false, forLoan: false, loanStatus: 'none',
        loanClub: undefined, loanWeeks: undefined, loanWageShare: undefined, loanFee: undefined, buyOptionFee: undefined,
        sellLockSeason: currentGame.season,
      };
      myPlayers.push(joinedPlayer);
      addedNames.push(`${joinedPlayer.name} (${fmt(ft.fee)})`);

      const srcTeam = updatedTeams.find((t) => t.id === ft.sourceTeamId);
      if (srcTeam) {
        srcTeam.players = srcTeam.players.filter((p) => p.id !== ft.player.id);
        srcTeam.xi = srcTeam.xi.filter((id) => id !== ft.player.id);
        srcTeam.budget = +(srcTeam.budget + ft.fee).toFixed(1);
      }
    }

    const finalTeams = updatedTeams.map((tm) => (tm.id === currentGame.teamId ? { ...tm, budget, players: myPlayers } : tm));
    const winLabel = windowKind === 'summer' ? trText(lang, 'trSale') : trText(lang, 'trLoan');
    const extraNews = addedNames.length
      ? [`${winLabel}: ${addedNames.join(', ')}.`]
      : [];

    return {
      game: {
        ...currentGame,
        teams: finalTeams,
        futureTransfers: remaining,
        news: extraNews.length ? [...extraNews, ...currentGame.news].slice(0, 60) : currentGame.news,
      },
      addedNames,
    };
  };

  const syncBoardRequestWindow = (prev: Game, totalWeeks: number): Partial<Record<BoardRequestKey, boolean>> => {
    const winKey = currentWindowKey(prev, totalWeeks);
    if (prev.usedBoardRequestsWindow !== winKey) return {};
    return prev.usedBoardRequests || {};
  };

  const playIntlBreak = () => {
    setG((prev) => {
      if (!prev.teamId || !prev.leagueId || !prev.teams.length) return prev;
      const leagueObj = LEAGUES.find((l) => l.id === prev.leagueId) || LEAGUES[0];
      const meNow = prev.teams.find((x) => x.id === prev.teamId) || prev.teams[0];
      if (!meNow) return prev;
      const curCycle = hydrateIntlCycle(prev.intlCycle, prev.season);

      const step = simulateIntlBreakWindow(curCycle, meNow, leagueObj.country, prev.season, prev.week, lang);
      const teams = prev.teams.map((tm) => {
        if (tm.id === meNow.id) {
          const healed = step.updatedPlayers.map((p) => ({ ...p, inj: p.inj > 0 ? p.inj - 1 : 0 }));
          const nextXi = buildXI(healed, tm.formation, tm.xi);
          return { ...tm, players: healed, xi: nextXi };
        }
        const healedOpp = tm.players.map((p) => ({ ...p, inj: p.inj > 0 ? p.inj - 1 : 0 }));
        return { ...tm, players: healedOpp, xi: buildXI(healedOpp, tm.formation, tm.xi) };
      });

      const nextGame: Game = {
        ...prev,
        teams,
        intlCycle: step.cycle,
        phase: 'season',
        breakWeeks: 0,
        news: [...step.news, ...prev.news].slice(0, 60),
      };
      if (activeSlot !== null) {
        void saveToSlot(activeSlot, nextGame);
      }
      return nextGame;
    });
    setMsg('');
    setHint('');
  };

  const advanceBreakWeek = () => {
    setG((prev) => {
      if (!prev.teamId || !prev.teams.length) return prev;
      const curBreakWeeks = prev.breakWeeks ?? 0;
      const remaining = Math.max(0, curBreakWeeks - 1);
      const isSummer = prev.phase === 'summer';
      const news: string[] = [];
      const returnedToPool: Player[] = [];

      const teams: Team[] = prev.teams.map((tm) => {
        const isMe = tm.id === prev.teamId;
        const nextPlayers: Player[] = [];

        for (const p of tm.players) {
          const healed: Player = { ...p, inj: p.inj > 0 ? p.inj - 1 : 0 };
          if (isMe && (healed.loanStatus === 'loaned_out' || healed.loanStatus === 'loaned_in')) {
            const ticked = tickLoanPlayer(
              healed,
              news,
              returnedToPool,
              tm.staff,
              tm.trainingFacilityLevel || 1,
              lang
            );
            if (ticked.player) nextPlayers.push(ticked.player);
          } else {
            nextPlayers.push(healed);
          }
        }

        const nextXi = buildXI(nextPlayers, tm.formation, tm.xi);
        return { ...tm, players: nextPlayers, xi: nextXi };
      });

      const updatedMe = teams.find((x) => x.id === prev.teamId) || teams[0];
      const worldPool = [...teams, ...(prev.euro?.rivals || []), ...(prev.cup?.extraTeams || [])];
      const freshSaleList = genClubSaleList(uniqTeamsByName(worldPool), updatedMe.id);
      const freshLoanList = genClubLoanList(uniqTeamsByName(worldPool), updatedMe.id);
      const freshFree = [...prev.freeAgents, ...returnedToPool];

      let nextOffers = [...prev.offers];
      const incoming = maybeGenerateIncomingOffer(updatedMe, nextOffers, prev.week, prev.season, [...worldPool, ...(prev.worldTeams || [])].filter((x, i, arr) => arr.findIndex((y) => y.id === x.id) === i));
      if (incoming) {
        const target = updatedMe.players.find((p) => p.id === incoming.playerId);
        if (target) {
          nextOffers = [incoming, ...nextOffers];
          news.push(
            tNews(lang, 'offer_in', {
              club: incoming.club,
              player: target.name,
              amount: fmt(incoming.amount),
            })
          );
        }
      }

      const totalW = prev.matches.length
        ? Math.max(...prev.matches.map((m) => m.week)) + 1
        : Math.max(1, (teams.length - 1) * 2);
      const nextPhase: Phase = remaining > 0 ? (prev.phase || 'season') : 'season';
      const nextWinKey = currentWindowKey({ ...prev, phase: nextPhase, breakWeeks: remaining }, totalW);
      const prevWinKey = currentWindowKey(prev, totalW);

      const baseNext: Game = {
        ...prev,
        teams,
        clubSaleList: freshSaleList,
        clubLoanList: freshLoanList,
        freeAgents: freshFree,
        offers: nextOffers,
        phase: nextPhase,
        breakWeeks: remaining,
        usedBoardRequestsWindow: nextWinKey,
        usedBoardRequests: nextWinKey !== prevWinKey ? {} : (prev.usedBoardRequests || {}),
        news: [...news.reverse(), ...prev.news].slice(0, 60),
      };

      const applied = applyAgreedFutureTransfers(baseNext, isSummer ? 'summer' : 'winter');
      if (activeSlot !== null) {
        void saveToSlot(activeSlot, applied.game);
      }
      return applied.game;
    });
    setMsg('');
    setHint('');
  };

  const buildMatchDayFor = (kind: 'league' | 'euro' | 'cup', m: Match, myT: Team, oppT: Team, iAmHomeX: boolean, neutralX: boolean): MatchDayInfo => {
    const leagueObj = LEAGUES.find((l) => l.id === g.leagueId) || LEAGUES[0];
    const curTable = buildTable(g.teams, g.matches);
    const totalW = g.matches.length ? Math.max(...g.matches.map((x) => x.week)) + 1 : 34;
    const myPos = Math.max(1, curTable.findIndex((r) => r.teamId === myT.id) + 1);
    const spec = computeTeamSeasonTarget(leagueObj, { name: myT.name, rating: myT.rating }, getLeagueQuota(g, leagueObj));
    const played = g.matches.filter((x) => x.hg !== undefined && (x.home === myT.id || x.away === myT.id));
    let streak = 0;
    for (let i = played.length - 1; i >= 0; i--) {
      const x = played[i];
      const my = x.home === myT.id ? x.hg! : x.ag!;
      const op = x.home === myT.id ? x.ag! : x.hg!;
      const r = my > op ? 1 : my < op ? -1 : 0;
      if (r === 0) break;
      if (streak === 0) streak = r;
      else if (Math.sign(streak) === r) streak += r;
      else break;
    }
    const firstPts = curTable[0]?.pts ?? 0;
    const myPts = curTable.find((r) => r.teamId === myT.id)?.pts ?? 0;
    const titleRace = myPos <= 2 && g.week >= totalW * 0.5 && firstPts - myPts <= 6;
    return computeMatchDay({
      seed: `${g.season}|${kind}|${m.home}|${m.away}|${m.week}|${m.stage || ''}|${m.leg || 0}`,
      lang, kind, stage: m.stage, week: m.week, totalWeeks: totalW,
      myTeam: myT, oppTeam: oppT, iAmHome: iAmHomeX, neutral: neutralX,
      mgrStars: computeManagerStars(g.profile), mgrPlayed: g.profile.played,
      myPos, tableLen: curTable.length, rel: leagueObj.rel, targetRank: spec.targetRank, streak, titleRace,
    });
  };

  const launchWithPreMatchNewspaper = (rawSession: LiveSession) => {
    const session: LiveSession = {
      ...rawSession,
      matchDay: buildMatchDayFor(rawSession.kind, rawSession.match, rawSession.myTeam, rawSession.oppTeam, rawSession.iAmHome, rawSession.neutral),
    };
    const leagueObj = LEAGUES.find((l) => l.id === g.leagueId) || LEAGUES[0];
    const curTable = buildTable(g.teams, g.matches);
    const totalW = g.matches.length ? Math.max(...g.matches.map((m) => m.week)) + 1 : 34;
    const myRank = Math.max(1, curTable.findIndex((r) => r.teamId === session.myTeam.id) + 1);
    const oppRank = Math.max(1, curTable.findIndex((r) => r.teamId === session.oppTeam.id) + 1);
    const firstPts = curTable[0]?.pts ?? 0;
    const myPts = curTable.find((r) => r.teamId === session.myTeam.id)?.pts ?? 0;

    const preIssue = evaluateCriticalMatchNewspaper({
      phase: 'pre',
      lang,
      country: leagueObj.country,
      season: g.season,
      kind: session.kind,
      stage: session.match.stage,
      round: session.match.round,
      myTeamName: session.myTeam.name,
      oppTeamName: session.oppTeam.name,
      week: g.week,
      totalWeeks: totalW,
      myRank,
      oppRank,
      tableLength: curTable.length,
      relCount: leagueObj.rel,
      pointsGapToFirst: Math.max(0, firstPts - myPts),
      trust: g.trust,
    });

    if (preIssue) {
      setQueuedLive(session);
      setNewspaper(preIssue);
    } else {
      setLive(session);
    }
  };

  const handleCloseNewspaper = () => {
    setNewspaper(null);
    if (queuedLive) {
      const nextSession = queuedLive;
      setQueuedLive(null);
      setLive(nextSession);
    }
  };

  const startEuroLive = () => {
    if (!g.euro || !g.teamId || !g.leagueId || g.euro.eliminated) return;
    const meRaw = g.teams.find((x) => x.id === g.teamId) || g.teams[0];
    if (!meRaw) return;
    const myTeam: Team = { ...meRaw, xi: buildXI(meRaw.players, meRaw.formation, meRaw.xi) };
    const m = [...g.euro.leagueMatches, ...g.euro.knockout].find(
      (x) => x.week === g.week && x.hg === undefined && (x.home === meRaw.id || x.away === meRaw.id)
    );
    if (!m) return;
    const oppId = m.home === meRaw.id ? m.away : m.home;
    const oppRaw = g.euro.rivals.find((r) => r.id === oppId) || g.euro.rivals[0];
    if (!oppRaw) return;
    const oppTeam: Team = { ...oppRaw, xi: buildXI(oppRaw.players, oppRaw.formation, oppRaw.xi) };
    const meta = CUP_META[g.euro.cup];
    const cupTitle = tCupName(lang, g.euro.cup);

    let aggBaseHome = 0, aggBaseAway = 0;
    if (m.leg === 2) {
      const leg1 = g.euro.knockout.find((x) => x.stage === m.stage && x.leg === 1);
      if (leg1 && leg1.hg !== undefined && leg1.ag !== undefined) {
        aggBaseHome = leg1.ag;
        aggBaseAway = leg1.hg;
      }
    }

    const legLabel = m.leg === 1 ? ' (1)' : m.leg === 2 ? ' (2)' : '';
    const isKoDecider = m.stage === 'Final' || m.leg === 2 || (m.stage !== 'Lig' && !m.leg);

    launchWithPreMatchNewspaper({
      kind: 'euro', match: m, myTeam, oppTeam, iAmHome: m.home === meRaw.id,
      neutral: m.stage === 'Final', knockout: isKoDecider, aggBaseHome, aggBaseAway,
      subtitle: m.stage === 'Lig' ? `${cupTitle} • MD ${(m.round ?? 0) + 1}` : `${cupTitle} • ${m.stage}${legLabel}`,
      badgeColor: meta.color,
    });
  };

  const startCupLive = () => {
    if (!g.cup || !g.teamId || !g.leagueId || g.cup.eliminated) return;
    const leagueObj = LEAGUES.find((l) => l.id === g.leagueId) || LEAGUES[0];
    const meRaw = g.teams.find((x) => x.id === g.teamId) || g.teams[0];
    if (!meRaw) return;
    const myTeam: Team = { ...meRaw, xi: buildXI(meRaw.players, meRaw.formation, meRaw.xi) };
    const m = g.cup.matches.find((x) => x.week === g.week && x.hg === undefined);
    if (!m) return;
    const oppId = m.home === meRaw.id ? m.away : m.home;
    const oppRaw =
      g.teams.find((x) => x.id === oppId) ||
      g.cup.extraTeams.find((x) => x.id === oppId) ||
      g.teams.find((x) => x.id !== meRaw.id) ||
      g.cup.extraTeams[0];
    if (!oppRaw) return;
    const oppTeam: Team = { ...oppRaw, xi: buildXI(oppRaw.players, oppRaw.formation, oppRaw.xi) };

    let aggBaseHome = 0, aggBaseAway = 0;
    if (m.leg === 2) {
      const leg1 = g.cup.matches.find((x) => x.stage === m.stage && x.leg === 1);
      if (leg1 && leg1.hg !== undefined && leg1.ag !== undefined) {
        aggBaseHome = leg1.ag;
        aggBaseAway = leg1.hg;
      }
    }

    const legLabel = m.leg === 1 ? ' (1)' : m.leg === 2 ? ' (2)' : '';
    const isKoDecider = m.stage === 'Final' || m.leg === 2 || !m.leg;

    launchWithPreMatchNewspaper({
      kind: 'cup', match: m, myTeam, oppTeam, iAmHome: m.home === meRaw.id,
      neutral: m.stage === 'Final', knockout: isKoDecider, aggBaseHome, aggBaseAway,
      subtitle: `${tLeagueCupName(lang, leagueObj)} • ${m.stage}${legLabel}`,
      badgeColor: DOM_COLOR,
    });
  };

  const ensureTeamMatchForWeek = (gameObj: Game, targetWeek: number, teamId: string): Match | undefined => {
    const existing = gameObj.matches.find(
      (m) => m.week === targetWeek && (m.home === teamId || m.away === teamId)
    );
    if (existing) return existing;
    const oppCandidate = gameObj.teams.find((tm) => tm.id !== teamId);
    if (!oppCandidate) return undefined;
    return {
      week: targetWeek,
      home: targetWeek % 2 === 0 ? teamId : oppCandidate.id,
      away: targetWeek % 2 === 0 ? oppCandidate.id : teamId,
    };
  };

  const startLeagueLive = () => {
    if (!g.teamId || !g.leagueId) return;
    const meRaw = g.teams.find((x) => x.id === g.teamId) || g.teams[0];
    if (!meRaw) return;

    const totalW = g.matches.length ? Math.max(...g.matches.map((m) => m.week)) + 1 : Math.max(1, (g.teams.length - 1) * 2);
    const matchWeek = Math.min(g.week, Math.max(0, totalW - 1));
    const m = ensureTeamMatchForWeek(g, matchWeek, meRaw.id);
    if (!m) {
      const nextW = g.week + 1;
      setG((prev) => ({
        ...prev,
        week: nextW,
        phase: nextW >= totalW ? 'season' : prev.phase,
      }));
      return;
    }

    const oppId = m.home === meRaw.id ? m.away : m.home;
    const oppRaw =
      g.teams.find((x) => x.id === oppId) ||
      g.teams.find((x) => x.id !== meRaw.id) ||
      generateTeam(`opp-fb-${uid()}`, { name: 'Rakip SK', rating: 70 });

    const myTeam: Team = { ...meRaw, xi: buildXI(meRaw.players, meRaw.formation, meRaw.xi) };
    const oppTeam: Team = { ...oppRaw, xi: buildXI(oppRaw.players, oppRaw.formation, oppRaw.xi) };
    launchWithPreMatchNewspaper({
      kind: 'league', match: { ...m, week: matchWeek }, myTeam, oppTeam, iAmHome: m.home === meRaw.id,
      neutral: false, knockout: false, subtitle: `${trText(lang, 'tabLeague')} • ${matchWeek + 1}`,
    });
  };

  const commitEuro = (session: LiveSession, res: LiveResult) => {
    if (!g.euro || !g.teamId || !g.leagueId) return;
    const eu = g.euro;
    const meta = CUP_META[eu.cup];
    const prizeCfg = EURO_PRIZE_MONEY[eu.cup];
    const cupTitle = tCupName(lang, eu.cup);
    const cupShort = tCupShort(lang, eu.cup);
    const coeffRules = EURO_COEFF_MATCH[eu.cup];
    const myTeam: Team = { ...session.myTeam, formation: res.finalFormation };
    const rivalsFixed = eu.rivals.map((rv) => ({ ...rv, xi: buildXI(rv.players, rv.formation) }));
    const findTeam = (id: string) => (id === g.teamId ? myTeam : rivalsFixed.find((r) => r.id === id)!);

    const news: string[] = [];
    const goalMap = new Map<string, number>();
    const assistMap = new Map<string, number>();
    const recordEvents = (evs: MatchEvent[]) => {
      evs.forEach((e) => {
        if (e.kind === 'goal') {
          goalMap.set(e.pid, (goalMap.get(e.pid) || 0) + 1);
          if (e.assistId) assistMap.set(e.assistId, (assistMap.get(e.assistId) || 0) + 1);
        }
      });
    };
    recordEvents(res.events);
    const { yellowMap, redMap } = collectCards(res.events);

    const myG = session.iAmHome ? res.hg : res.ag;
    const opG = session.iAmHome ? res.ag : res.hg;
    const myPen = session.iAmHome ? res.penH : res.penA;
    const opPen = session.iAmHome ? res.penA : res.penH;
    const won = myG > opG || (myG === opG && (myPen ?? 0) > (opPen ?? 0));
    const myResult: 'W' | 'D' | 'L' = myG > opG ? 'W' : myG < opG ? 'L' : won ? 'W' : 'D';

    let coeffEarned = myG > opG ? coeffRules.win : myG === opG ? coeffRules.draw : coeffRules.loss;
    let prize = 0, trustDelta = 0, repDelta = myG > opG ? 1 : myG < opG ? -1 : 0;
    let eliminated = eu.eliminated, champion = eu.champion;
    let nextRivals = [...rivalsFixed];
    let nextLeague = [...eu.leagueMatches];
    let nextKo = [...eu.knockout];
    const newTrophies: Trophy[] = [];

    if (session.match.stage === 'Lig') {
      let playedRound = 0;
      nextLeague = eu.leagueMatches.map((m) => {
        if (m.week !== g.week || m.hg !== undefined) return m;
        playedRound = m.round ?? 0;
        if (m.home === g.teamId || m.away === g.teamId) {
          const matchPrize = myG > opG ? prizeCfg.win : myG === opG ? prizeCfg.draw : prizeCfg.loss;
          prize += matchPrize;
          if (myG > opG) trustDelta += 2;
          else if (myG < opG) trustDelta -= 1;
          news.push(tNews(lang, myG > opG ? 'match_w' : myG === opG ? 'match_d' : 'match_l', {
            tag: cupShort, home: findTeam(m.home).name, hg: res.hg, ag: res.ag, away: findTeam(m.away).name,
            motm: ` (+${fmt(matchPrize)})`,
          }));
          return { ...m, hg: res.hg, ag: res.ag, events: res.events };
        }
        const r = simulateMatch(findTeam(m.home), findTeam(m.away));
        recordEvents(r.events);
        return { ...m, ...r };
      });

      if (playedRound === 7) {
        const lTable = euroLeagueTable({ ...eu, leagueMatches: nextLeague }, [myTeam, ...nextRivals]);
        const myPos = lTable.findIndex((r) => r.teamId === g.teamId) + 1;
        if (myPos >= 1 && myPos <= 8) {
          const usedNames = [myTeam.name, ...nextRivals.map((r) => r.name)];
          const r16Team = generateTeam(`eu-r16-${uid()}`, pickEuroRivalSeeds(eu.cup, g.leagueId, usedNames, 1)[0]);
          nextRivals = [...nextRivals, r16Team];
          nextKo = [...nextKo, ...makeTwoLegTie('Son 16', EURO_KO_WEEKS['Son 16'], myPos <= 4 ? r16Team.id : g.teamId, myPos <= 4 ? g.teamId : r16Team.id)];
          prize += prizeCfg.roundOf16; coeffEarned += EURO_COEFF_PASS; trustDelta += 5; repDelta += 2;
        } else if (myPos >= 9 && myPos <= 24) {
          const usedNames = [myTeam.name, ...nextRivals.map((r) => r.name)];
          const poTeam = generateTeam(`eu-po-${uid()}`, pickEuroRivalSeeds(eu.cup, g.leagueId, usedNames, 1)[0]);
          nextRivals = [...nextRivals, poTeam];
          nextKo = [...nextKo, ...makeTwoLegTie('Play-Off', EURO_KO_WEEKS['Play-Off'], myPos <= 16 ? poTeam.id : g.teamId, myPos <= 16 ? g.teamId : poTeam.id)];
          coeffEarned += EURO_COEFF_PASS; trustDelta += 2; repDelta += 1;
        } else {
          eliminated = true; trustDelta -= 3; repDelta -= 1;
          news.push(tNews(lang, 'elim', { title: cupTitle }));
        }
      }
    } else {
      const koIdx = eu.knockout.findIndex((m) => m.week === g.week && m.hg === undefined);
      if (koIdx !== -1) {
        const m = eu.knockout[koIdx];
        const matchPrize = myG > opG ? prizeCfg.win : myG === opG ? prizeCfg.draw : prizeCfg.loss;
        prize += matchPrize;
        const nm: Match = { ...m, hg: res.hg, ag: res.ag, events: res.events, penH: res.penH, penA: res.penA };
        nextKo = eu.knockout.map((x, idx) => (idx === koIdx ? nm : x));

        if (m.leg === 1) {
          news.push(tNews(lang, myG > opG ? 'match_w' : myG === opG ? 'match_d' : 'match_l', { tag: `${cupShort} ${m.stage} (1)`, home: findTeam(m.home).name, hg: res.hg, ag: res.ag, away: findTeam(m.away).name, motm: ` (+${fmt(matchPrize)})` }));
        } else {
          const leg1 = m.leg === 2 ? eu.knockout.find((x) => x.stage === m.stage && x.leg === 1) : undefined;
          const aggH = res.hg + (leg1?.ag ?? 0);
          const aggA = res.ag + (leg1?.hg ?? 0);
          const myAgg = session.iAmHome ? aggH : aggA;
          const opAgg = session.iAmHome ? aggA : aggH;
          const tiedWon = myAgg > opAgg || (myAgg === opAgg && (myPen ?? 0) > (opPen ?? 0));
          const penTxt = res.penH !== undefined ? ` (${res.penH}-${res.penA} P)` : '';
          const aggTxt = m.leg === 2 ? ` [${aggH}-${aggA}]` : '';

          if (tiedWon) {
            if (m.stage === 'Final') {
              const stageAndChampPrize = prizeCfg.final + prizeCfg.champion;
              champion = true; prize += stageAndChampPrize; coeffEarned += EURO_COEFF_CHAMPION; trustDelta += 15;
              repDelta += eu.cup === 'UCL' ? 12 : eu.cup === 'UEL' ? 8 : 6;
              const kindMap: Record<CupType, Trophy['kind']> = { UCL: 'ucl', UEL: 'uel', UECL: 'uecl' };
              newTrophies.push({ season: g.season, club: myTeam.name, title: cupTitle, kind: kindMap[eu.cup] });
              news.push(tNews(lang, 'champ_win', { title: cupTitle, team: myTeam.name, prize: ` (+${fmt(prize)})` }));
            } else {
              const koOrder: EuroStage[] = ['Play-Off', 'Son 16', 'Çeyrek Final', 'Yarı Final', 'Final'];
              const nextStage = koOrder[koOrder.indexOf(m.stage as EuroStage) + 1] as 'Son 16' | 'Çeyrek Final' | 'Yarı Final' | 'Final';
              const stagePrize =
                nextStage === 'Son 16' ? prizeCfg.roundOf16
                : nextStage === 'Çeyrek Final' ? prizeCfg.quarterFinal
                : nextStage === 'Yarı Final' ? prizeCfg.semiFinal
                : prizeCfg.final;
              const usedNames = [myTeam.name, ...nextRivals.map((x) => x.name)];
              const nxtTeam = generateTeam(`eu-ko-${uid()}`, pickEuroRivalSeeds(eu.cup, g.leagueId, usedNames, 1)[0]);
              nextRivals = [...nextRivals, nxtTeam];
              const iHostFirst = Math.random() < 0.5;
              nextKo = [...nextKo, ...makeTwoLegTie(nextStage, EURO_KO_WEEKS[nextStage], iHostFirst ? g.teamId : nxtTeam.id, iHostFirst ? nxtTeam.id : g.teamId)];
              prize += stagePrize; coeffEarned += EURO_COEFF_PASS; trustDelta += 6; repDelta += 3;
              news.push(tNews(lang, 'match_w', { tag: `${cupShort} ${m.stage}`, home: findTeam(m.home).name, hg: res.hg, ag: `${res.ag}${penTxt}${aggTxt}`, away: findTeam(m.away).name, motm: ` (+${fmt(matchPrize + stagePrize)})` }));
            }
          } else {
            eliminated = true; trustDelta -= 2;
            news.push(tNews(lang, 'match_l', { tag: `${cupShort} ${m.stage}`, home: findTeam(m.home).name, hg: res.hg, ag: `${res.ag}${penTxt}${aggTxt}`, away: findTeam(m.away).name, motm: ` (+${fmt(matchPrize)})` }));
          }
        }
      }
    }

    nextRivals = nextRivals.map((rv) => ({
      ...rv,
      players: rv.players.map((p) => {
        const gl = goalMap.get(p.id) || 0, as = assistMap.get(p.id) || 0, played = rv.xi.includes(p.id);
        return { ...p, euGoals: p.euGoals + gl, euAssists: p.euAssists + as, euApps: p.euApps + (played ? 1 : 0), cGoals: p.cGoals + gl, cAssists: p.cAssists + as, cApps: p.cApps + (played ? 1 : 0) };
      }),
    }));

    const playedSet = new Set(res.playedIds);
    const updatedMePlayers = myTeam.players.map((p) => {
      const cardRes = applyCardOutcome(p, yellowMap, redMap, true, news, lang);
      if (p.inj > 0) return { ...p, ...cardRes };
      const gl = goalMap.get(p.id) || 0, as = assistMap.get(p.id) || 0, played = playedSet.has(p.id);
      let { form, morale, inj, injReason } = p;
      if (played) {
        form += (myResult === 'W' ? 0.4 : myResult === 'L' ? -0.4 : 0) + gl * 0.5 + as * 0.3;
        morale += myResult === 'W' ? 3 : myResult === 'L' ? -2 : 0;
        if (Math.random() < 0.02) { inj = rnd(1, 4); injReason = pickInjuryReason(lang); news.push(tNews(lang, 'injury', { player: p.name, weeks: inj })); }
      }
      return {
        ...p, ...cardRes, form: clamp(form, 1, 10), morale: clamp(morale, 40, 100), inj, injReason: inj > 0 ? injReason : undefined,
        euGoals: p.euGoals + gl, euAssists: p.euAssists + as, euApps: p.euApps + (played ? 1 : 0),
        cGoals: p.cGoals + gl, cAssists: p.cAssists + as, cApps: p.cApps + (played ? 1 : 0),
      };
    });

    const teams = g.teams.map((tm) =>
      tm.id === g.teamId
        ? { ...tm, formation: res.finalFormation, xi: buildXI(updatedMePlayers, res.finalFormation, myTeam.xi), players: updatedMePlayers, budget: +(tm.budget + prize).toFixed(1) }
        : tm
    );

    const nextProfile = recordProfileMatch(g.profile, myG, opG, repDelta);
    if (newTrophies.length) nextProfile.trophies = [...newTrophies, ...nextProfile.trophies];

    const currentLeagueObj = LEAGUES.find((l) => l.id === g.leagueId)!;
    const nextCountryPoints = { ...g.countryPoints };
    if (!currentLeagueObj.isSecondDiv) {
      nextCountryPoints[g.leagueId] = +((nextCountryPoints[g.leagueId] || 0) + coeffEarned).toFixed(2);
    }

    const nextTrust = clamp(g.trust + trustDelta, 0, 100);
    const nextOver = nextTrust <= 0;
    const np = evaluateCriticalMatchNewspaper({
      phase: 'post', lang, country: currentLeagueObj.country, season: g.season,
      kind: 'euro', stage: session.match.stage, round: session.match.round,
      myTeamName: myTeam.name, oppTeamName: session.oppTeam.name, myGoals: myG, oppGoals: opG,
      wonOnPens: myG === opG && (myPen ?? 0) > (opPen ?? 0),
      lostOnPens: myG === opG && (myPen ?? 0) < (opPen ?? 0),
      week: g.week, totalWeeks: 34, myRank: 1, oppRank: 1, tableLength: 20, relCount: 3, pointsGapToFirst: 0,
      trust: nextTrust, motmName: res.motm?.name,
    });
    if (np) setNewspaper(np);

    const nextGameState: Game = {
      ...g,
      teams, profile: nextProfile, countryPoints: nextCountryPoints, trust: nextTrust,
      over: nextOver,
      overReason: nextOver ? 'trust' : g.overReason,
      jobOffers: nextOver ? generateJobOffers(nextProfile, currentLeagueObj.id, myTeam.name, 2, g.leagueQuotas, true, 0, lang) : g.jobOffers,
      euro: { ...eu, rivals: nextRivals, leagueMatches: nextLeague, knockout: nextKo, eliminated, champion },
      news: [...news.reverse(), ...g.news].slice(0, 60),
    };
    setG(nextGameState);
    setHint(''); setMsg('');
    if (activeSlot !== null) {
      void saveToSlot(activeSlot, nextGameState);
    }
  };

  const commitCup = (session: LiveSession, res: LiveResult) => {
    if (!g.cup || !g.teamId || !g.leagueId) return;
    const cup = g.cup;
    const currentLeagueObj = LEAGUES.find((l) => l.id === g.leagueId)!;
    const cupTitle = tLeagueCupName(lang, currentLeagueObj);
    const myTeam: Team = { ...session.myTeam, formation: res.finalFormation };
    const idx = cup.matches.findIndex((m) => m.week === g.week && m.hg === undefined);
    if (idx === -1) return;
    const m = cup.matches[idx];
    const stage = m.stage as DomStage;
    const findName = (id: string) => g.teams.find((x) => x.id === id)?.name || cup.extraTeams.find((x) => x.id === id)?.name || '?';

    const myG = session.iAmHome ? res.hg : res.ag;
    const opG = session.iAmHome ? res.ag : res.hg;
    const myPen = session.iAmHome ? res.penH : res.penA;
    const opPen = session.iAmHome ? res.penA : res.penH;

    const updatedMatch: Match = { ...m, hg: res.hg, ag: res.ag, events: res.events, penH: res.penH, penA: res.penA };
    let nextMatches = cup.matches.map((x, i) => (i === idx ? updatedMatch : x));
    let nextExtra = [...cup.extraTeams];
    let nextUsed = [...cup.usedOppIds];
    let eliminated = cup.eliminated, champion = cup.champion;
    let prize = 0, trustDelta = 0, repDelta = myG > opG ? 1 : myG < opG ? -1 : 0;
    const newTrophies: Trophy[] = [];
    const news: string[] = [];
    let won = myG > opG;

    if (m.leg === 1) {
      news.push(tNews(lang, 'match_d', { tag: `${cupTitle} ${stage} (1)`, home: findName(m.home), hg: res.hg, ag: res.ag, away: findName(m.away), motm: '' }));
    } else {
      const leg1 = m.leg === 2 ? cup.matches.find((x) => x.stage === stage && x.leg === 1) : undefined;
      const aggH = res.hg + (leg1?.ag ?? 0);
      const aggA = res.ag + (leg1?.hg ?? 0);
      const myAgg = session.iAmHome ? aggH : aggA;
      const opAgg = session.iAmHome ? aggA : aggH;
      won = myAgg > opAgg || (myAgg === opAgg && (myPen ?? 0) > (opPen ?? 0));
      const penTxt = res.penH !== undefined ? ` (${res.penH}-${res.penA} P)` : '';
      const aggTxt = m.leg === 2 ? ` [${aggH}-${aggA}]` : '';
      news.push(tNews(lang, won ? 'match_w' : 'match_l', { tag: `${cupTitle} ${stage}`, home: findName(m.home), hg: res.hg, ag: `${res.ag}${penTxt}${aggTxt}`, away: findName(m.away), motm: '' }));

      if (won) {
        prize = DOM_PRIZE[stage];
        if (stage === 'Final') {
          champion = true; trustDelta = 12; repDelta = 6;
          newTrophies.push({ season: g.season, club: myTeam.name, title: cupTitle, kind: 'cup' });
          news.push(tNews(lang, 'champ_win', { title: cupTitle, team: myTeam.name, prize: ` (+${fmt(prize)})` }));
        } else {
          const order: DomStage[] = ['Son 16', 'Çeyrek Final', 'Yarı Final', 'Final'];
          const nextStage = order[order.indexOf(stage) + 1];
          const cupLeagueObj = LEAGUES.find((l) => l.id === g.leagueId) || LEAGUES[0];
          const draw = drawDomesticOpponent(nextStage, g.teams, countryCupPool(cupLeagueObj, undefined, g.worldTeams, g.worldLeagues), g.teamId, nextUsed, nextExtra.map((x) => x.name));
          if (draw.extra) nextExtra = [...nextExtra, draw.extra];
          nextUsed = [...nextUsed, draw.oppId];
          const iHostFirst = Math.random() < 0.5;
          nextMatches = [...nextMatches, ...makeTwoLegTie(nextStage, DOM_WEEKS[nextStage], iHostFirst ? g.teamId : draw.oppId, iHostFirst ? draw.oppId : g.teamId)];
          trustDelta = 3;
        }
      } else {
        eliminated = true; trustDelta = -2;
      }
    }

    const goalMap = new Map<string, number>();
    const assistMap = new Map<string, number>();
    res.events.forEach((e) => {
      if (e.kind === 'goal') {
        goalMap.set(e.pid, (goalMap.get(e.pid) || 0) + 1);
        if (e.assistId) assistMap.set(e.assistId, (assistMap.get(e.assistId) || 0) + 1);
      }
    });
    const { yellowMap, redMap } = collectCards(res.events);
    const playedSet = new Set(res.playedIds);

    const applyCupStats = (pl: Player, isMePlayer: boolean, played: boolean): Player => {
      const gl = goalMap.get(pl.id) || 0, as = assistMap.get(pl.id) || 0;
      if (!isMePlayer) {
        return { ...pl, cupGoals: pl.cupGoals + gl, cupAssists: pl.cupAssists + as, cupApps: pl.cupApps + (played ? 1 : 0), cGoals: pl.cGoals + gl, cAssists: pl.cAssists + as, cApps: pl.cApps + (played ? 1 : 0) };
      }
      const cardRes = applyCardOutcome(pl, yellowMap, redMap, true, news, lang);
      if (pl.inj > 0) return { ...pl, ...cardRes };
      let { form, morale, inj, injReason } = pl;
      if (played) {
        form += (won ? 0.4 : -0.3) + gl * 0.5 + as * 0.3;
        morale += won ? 3 : -2;
        if (Math.random() < 0.02) { inj = rnd(1, 3); injReason = pickInjuryReason(lang); news.push(tNews(lang, 'injury', { player: pl.name, weeks: inj })); }
      }
      return {
        ...pl, ...cardRes, form: clamp(form, 1, 10), morale: clamp(morale, 40, 100), inj, injReason: inj > 0 ? injReason : undefined,
        cupGoals: pl.cupGoals + gl, cupAssists: pl.cupAssists + as, cupApps: pl.cupApps + (played ? 1 : 0),
        cGoals: pl.cGoals + gl, cAssists: pl.cAssists + as, cApps: pl.cApps + (played ? 1 : 0),
      };
    };

    const oppId = m.home === g.teamId ? m.away : m.home;
    const teams = g.teams.map((tm) => {
      if (tm.id === g.teamId) {
        const updatedPlayers = myTeam.players.map((p) => applyCupStats(p, true, playedSet.has(p.id)));
        return { ...tm, formation: res.finalFormation, xi: buildXI(updatedPlayers, res.finalFormation, myTeam.xi), players: updatedPlayers, budget: +(tm.budget + prize).toFixed(1) };
      }
      if (tm.id === oppId) return { ...tm, players: tm.players.map((p) => applyCupStats(p, false, tm.xi.includes(p.id))) };
      return tm;
    });

    nextExtra = nextExtra.map((tm) => (tm.id === oppId ? { ...tm, players: tm.players.map((p) => applyCupStats(p, false, tm.xi.includes(p.id))) } : tm));
    const nextProfile = recordProfileMatch(g.profile, myG, opG, repDelta);
    if (newTrophies.length) nextProfile.trophies = [...newTrophies, ...nextProfile.trophies];

    const nextTrust = clamp(g.trust + trustDelta, 0, 100);
    const nextOver = nextTrust <= 0;
    const np = evaluateCriticalMatchNewspaper({
      phase: 'post', lang, country: currentLeagueObj.country, season: g.season,
      kind: 'cup', stage,
      myTeamName: myTeam.name, oppTeamName: session.oppTeam.name, myGoals: myG, oppGoals: opG,
      wonOnPens: myG === opG && (myPen ?? 0) > (opPen ?? 0),
      lostOnPens: myG === opG && (myPen ?? 0) < (opPen ?? 0),
      week: g.week, totalWeeks: 34, myRank: 1, oppRank: 1, tableLength: 20, relCount: 3, pointsGapToFirst: 0,
      trust: nextTrust, motmName: res.motm?.name,
    });
    if (np) setNewspaper(np);

    const nextGameState: Game = {
      ...g, teams, profile: nextProfile, trust: nextTrust,
      over: nextOver,
      overReason: nextOver ? 'trust' : g.overReason,
      jobOffers: nextOver ? generateJobOffers(nextProfile, currentLeagueObj.id, myTeam.name, 2, g.leagueQuotas, true, 0, lang) : g.jobOffers,
      cup: { ...cup, matches: nextMatches, extraTeams: nextExtra, usedOppIds: nextUsed, eliminated, champion },
      news: [...news.reverse(), ...g.news].slice(0, 60),
    };
    setG(nextGameState);
    setHint(''); setMsg('');
    if (activeSlot !== null) {
      void saveToSlot(activeSlot, nextGameState);
    }
  };

  const commitLeague = (session: LiveSession, res: LiveResult) => {
    const league = LEAGUES.find((l) => l.id === g.leagueId) || LEAGUES[0];
    const teams0 = g.teams.map((tm) => ({
      ...tm,
      formation: tm.id === g.teamId ? res.finalFormation : tm.formation,
      xi: tm.id === g.teamId ? buildXI(tm.players, res.finalFormation, session.myTeam.xi) : buildXI(tm.players, tm.formation),
    }));
    const byId = new Map<string, Team>(teams0.map((x): [string, Team] => [x.id, x]));
    const resMap = new Map<string, 'W' | 'D' | 'L'>();
    const goalMap = new Map<string, number>();
    const assistMap = new Map<string, number>();
    const weekEvents: MatchEvent[] = [];
    const news: string[] = [];
    const returnedToPool: Player[] = [];
    let trustDelta = 0, myG = 0, opG = 0;

    const matches = g.matches.map((m) => {
      if (m.week !== g.week) return m;
      const isMine = m.home === g.teamId || m.away === g.teamId;
      const hTeamObj = byId.get(m.home) || teams0[0];
      const aTeamObj = byId.get(m.away) || teams0[1] || teams0[0];
      const r = isMine ? { hg: res.hg, ag: res.ag, events: res.events } : simulateMatch(hTeamObj, aTeamObj);
      resMap.set(m.home, r.hg > r.ag ? 'W' : r.hg < r.ag ? 'L' : 'D');
      resMap.set(m.away, r.ag > r.hg ? 'W' : r.ag < r.hg ? 'L' : 'D');
      weekEvents.push(...r.events);
      r.events.forEach((e) => {
        if (e.kind === 'goal') {
          goalMap.set(e.pid, (goalMap.get(e.pid) || 0) + 1);
          if (e.assistId) assistMap.set(e.assistId, (assistMap.get(e.assistId) || 0) + 1);
        }
      });
      if (isMine) {
        const motmText = res.motm ? ` • MOTM: ${res.motm.name} (${res.motm.rating})` : '';
        const iAmHome = m.home === g.teamId;
        myG = iAmHome ? r.hg : r.ag;
        opG = iAmHome ? r.ag : r.hg;
        news.push(tNews(lang, myG > opG ? 'match_w' : myG === opG ? 'match_d' : 'match_l', {
          tag: `${trText(lang, 'fixWeekShort')}${g.week + 1}`,
          home: hTeamObj.name,
          hg: r.hg,
          ag: r.ag,
          away: aTeamObj.name,
          motm: motmText,
        }));
        const d = (byId.get(g.teamId!)?.rating ?? 70) - (byId.get(iAmHome ? m.away : m.home)?.rating ?? 70);
        if (myG > opG) trustDelta += d < -5 ? 3 : 2;
        else if (myG < opG) trustDelta -= d > 5 ? 3 : 2;
        else trustDelta += d < -5 ? 1 : d > 5 ? -1 : 0;
      }
      return { ...m, ...r };
    });

    const { yellowMap, redMap } = collectCards(weekEvents);
    const myPlayed = new Set(res.playedIds);

    const teams = teams0.map((tm) => {
      const isMe = tm.id === g.teamId;
      const r = resMap.get(tm.id);
      const trMeta = isMe ? getTrainingMeta(tm.trainingFocus) : TRAINING_PROGRAMS[0];
      const fitStars = isMe ? (tm.staff?.fitness?.stars || 0) : 0;
      const facLvl = isMe ? (tm.trainingFacilityLevel || 1) : 1;

      const players: Player[] = [];
      for (const rawPlayer of tm.players) {
        let cur: Player = rawPlayer;
        if (isMe && (cur.loanStatus === 'loaned_out' || cur.loanStatus === 'loaned_in')) {
          const ticked = tickLoanPlayer(cur, news, returnedToPool, tm.staff, facLvl, lang);
          if (!ticked.player) continue;
          cur = ticked.player;
        }
        const cardRes = applyCardOutcome(cur, yellowMap, redMap, isMe, news, lang);
        let { form, morale, inj, injReason } = cur;
        const gl = goalMap.get(cur.id) || 0, as = assistMap.get(cur.id) || 0;
        const played = isMe ? myPlayed.has(cur.id) : tm.xi.includes(cur.id);
        if (inj > 0) {
          const fastHeal = isMe && (trMeta.focus === 'Kondisyon' || fitStars >= 4) && Math.random() < 0.25 ? 2 : 1;
          inj = Math.max(0, inj - fastHeal);
          if (inj === 0) injReason = undefined;
        } else if (played) {
          form += (r === 'W' ? 0.5 : r === 'L' ? -0.5 : 0) + gl * 0.5 + as * 0.3 + (isMe ? trMeta.formDelta : 0);
          morale += r === 'W' ? 3 : r === 'L' ? -3 : 0;
          const injProb = 0.03 * (isMe ? trMeta.injRisk * (1 - fitStars * 0.05) : 1);
          if (Math.random() < injProb) { inj = rnd(1, 6); injReason = pickInjuryReason(lang); if (isMe) news.push(tNews(lang, 'injury', { player: cur.name, weeks: inj })); }
        } else {
          form += (5 - form) * 0.3 + (isMe ? trMeta.formDelta * 0.5 : 0);
          morale -= 1;
        }

        let updated: Player = {
          ...cur, ...cardRes, form: clamp(form, 1, 10), morale: clamp(morale, 40, 100), inj, injReason: inj > 0 ? injReason : undefined,
          goals: cur.goals + gl, assists: cur.assists + as, apps: cur.apps + (played ? 1 : 0),
          cGoals: cur.cGoals + gl, cAssists: cur.cAssists + as, cApps: cur.cApps + (played ? 1 : 0),
        };

        if (isMe && updated.loanStatus !== 'loaned_out') {
          const gain = weeklyDevGain(updated, false, tm.staff, tm.trainingFocus, facLvl);
          const grown = applyBalancedGrowth(updated, gain);
          updated = grown.player;
          if (grown.leveled) news.push(tNews(lang, 'dev', { player: updated.name, rating: updated.rating }));
        }
        players.push(updated);
      }

      let budget = tm.budget;
      if (isMe) {
        const stadBonus = Math.max(0, (tm.stadiumLevel || 1) - 1) * 0.35;
        const weeklyIncome = 1.2 + tm.rating / 22 + stadBonus + (r === 'W' ? 2.0 : r === 'D' ? 0.5 : 0);
        const weeklyWage = totalWeeklyWage(players, tm.staff);
        budget = +(tm.budget + weeklyIncome - weeklyWage).toFixed(1);
      }
      const nextXi = buildXI(players, tm.formation, tm.xi);
      return { ...tm, players, budget, xi: nextXi };
    });

    const nextWeek = g.week + 1;
    const totalWeeks = matches.length ? Math.max(...matches.map((m) => m.week)) + 1 : Math.max(1, (teams.length - 1) * 2);
    const half = Math.floor(totalWeeks / 2);

    const curCycle = hydrateIntlCycle(g.intlCycle, g.season);
    const enteringWinterStart = nextWeek === half - 1;
    const enteringWinterBreak = nextWeek === half;
    const enteringIntlBreak =
      !enteringWinterBreak &&
      nextWeek < totalWeeks &&
      INTL_BREAK_WEEKS.includes(nextWeek) &&
      !curCycle.playedBreakWeeks.includes(nextWeek);

    const nextPhase: Phase = enteringWinterBreak ? 'winter' : enteringIntlBreak ? 'intl_break' : 'season';
    const nextBreakWeeks = enteringWinterBreak ? 1 : 0;
    const nextWindowOpen = nextWeek < 2 || enteringWinterStart || enteringWinterBreak;

    const worldPool = [...teams, ...(g.worldTeams || []).filter((wt) => !teams.some((t0) => t0.id === wt.id)), ...(g.euro?.rivals || []), ...(g.cup?.extraTeams || [])];
    const nextWorldLeagues = advanceWorldLeaguesWeek(g.worldLeagues, worldPool, league.id, nextWeek);

    const refreshTransfer = nextWeek % 6 === 0 || enteringWinterStart || enteringWinterBreak;
    const clubSaleList = refreshTransfer ? genClubSaleList(uniqTeamsByName(worldPool), g.teamId!) : g.clubSaleList;
    const clubLoanList = refreshTransfer ? genClubLoanList(uniqTeamsByName(worldPool), g.teamId!) : g.clubLoanList;
    const freeAgents = [...g.freeAgents, ...returnedToPool];
    const coachMarket = refreshTransfer ? genCoachMarket() : g.coachMarket;

    if (enteringIntlBreak) {
      news.push(trText(lang, 'intlBreakBanner'));
    }

    let nextAcademy = g.academy;
    const youthCoachStars = teams.find((x) => x.id === g.teamId)?.staff?.youth?.stars || 0;
    if (nextWeek % 4 === 0 && g.academy.youth.length > 0) {
      const developed = g.academy.youth.map((y) => {
        const cap = Math.min(y.pot ?? 85, 65 + g.academy.level * 5 + youthCoachStars);
        if (y.rating < cap && Math.random() < 0.25 + g.academy.level * 0.06 + youthCoachStars * 0.04) {
          const rating = y.rating + 1;
          return { ...y, rating, val: valueOf(rating, y.age), wage: wageOf(rating) };
        }
        return y;
      });
      nextAcademy = { ...nextAcademy, youth: developed };
    }

    const updatedMe = teams.find((x) => x.id === g.teamId) || teams[0];
    const validPlayerIds = new Set(updatedMe.players.map((p) => p.id));
    let nextOffers = nextWindowOpen ? g.offers.filter((o) => o.expiresWeek >= nextWeek && validPlayerIds.has(o.playerId)) : [];

    if (nextWindowOpen && nextWeek < totalWeeks) {
      const freshOffer = maybeGenerateIncomingOffer(updatedMe, nextOffers, nextWeek, g.season, worldPool);
      if (freshOffer) {
        const target = updatedMe.players.find((p) => p.id === freshOffer.playerId);
        if (target) {
          nextOffers = [freshOffer, ...nextOffers];
          news.push(tNews(lang, 'offer_in', { club: freshOffer.club, player: target.name, amount: fmt(freshOffer.amount) }));
        }
      }
    }

    const repMatchDelta = myG > opG ? 0.5 : myG < opG ? -0.5 : 0;
    let nextProfile = recordProfileMatch(g.profile, myG, opG, repMatchDelta);
    const trust = clamp(g.trust + trustDelta, 0, 100);
    const over = trust <= 0;
    let nextJobOffers = g.jobOffers;
    let nextCountryPoints = { ...g.countryPoints };
    let nextSeasonCoeffHistory: Record<number, Record<string, number>> = { ...(g.seasonCoeffHistory || {}) };
    let nextLeagueQuotas = { ...g.leagueQuotas };

    const afterTable = buildTable(teams, matches);

    if (nextWeek >= totalWeeks && !over) {
      const posMe = afterTable.findIndex((r) => r.teamId === g.teamId) + 1;
      const exp = expectedRank(teams, g.teamId!);
      const repSeasonDelta = clamp((exp - posMe) * 1.5, -8, 10) + (posMe === 1 ? 8 : 0);
      nextProfile = { ...nextProfile, rep: clamp(Math.round(nextProfile.rep + repSeasonDelta), 10, 100) };

      let seasonSuccessBonus = posMe <= exp ? 1 : 0;
      if (posMe === 1) {
        seasonSuccessBonus += 2;
        nextProfile = {
          ...nextProfile,
          trophies: [{ season: g.season, club: updatedMe.name, title: tLeagueName(lang, league), kind: 'league' }, ...nextProfile.trophies],
        };
        news.push(tNews(lang, 'champ_win', { title: tLeagueName(lang, league), team: updatedMe.name, prize: '' }));
      }
      if (g.cup?.champion) seasonSuccessBonus += 1;
      if (g.euro?.champion) seasonSuccessBonus += 2;

      const myLivePts = league.isSecondDiv ? 0 : (nextCountryPoints[league.id] ?? 0);
      const seasonPoints = simulateSeasonCpuEuroPoints(league.id, g.leagueQuotas, myLivePts);
      nextCountryPoints = seasonPoints;
      nextSeasonCoeffHistory[g.season] = { ...seasonPoints };

      const upcomingSeason = g.season + 1;
      nextLeagueQuotas = computeNextSeasonQuotas(upcomingSeason, nextSeasonCoeffHistory, g.leagueQuotas);

      const relegated = posMe > afterTable.length - league.rel;
      nextJobOffers = generateJobOffers(
        nextProfile, league.id, updatedMe.name, relegated ? 2 : 3, nextLeagueQuotas, relegated, seasonSuccessBonus, lang
      );
    } else if (over) {
      nextProfile = { ...nextProfile, rep: clamp(Math.round(nextProfile.rep - 6), 15, 100) };
      nextJobOffers = generateJobOffers(nextProfile, league.id, updatedMe.name, 2, nextLeagueQuotas, true, 0, lang);
    }

    const myRankAfter = afterTable.findIndex((r) => r.teamId === g.teamId) + 1;
    const oppRankAfter = afterTable.findIndex((r) => r.teamId === session.oppTeam.id) + 1;
    const firstPts = afterTable[0]?.pts ?? 0;
    const myPts = afterTable.find((r) => r.teamId === g.teamId)?.pts ?? 0;
    const np = evaluateCriticalMatchNewspaper({
      phase: 'post', lang, country: league.country, season: g.season, kind: 'league',
      myTeamName: session.myTeam.name, oppTeamName: session.oppTeam.name,
      myGoals: myG, oppGoals: opG, week: g.week, totalWeeks,
      myRank: myRankAfter, oppRank: oppRankAfter, tableLength: afterTable.length,
      relCount: league.rel, pointsGapToFirst: Math.max(0, firstPts - myPts),
      trust, motmName: res.motm?.name,
    });
    if (np) setNewspaper(np);

    const candidateState: Game = { ...g, teams, matches, week: nextWeek, phase: nextPhase, breakWeeks: nextBreakWeeks };
    const nextWinKey = currentWindowKey(candidateState, totalWeeks);
    const prevWinKey = currentWindowKey(g, totalWeeks);

    const baseState: Game = {
      ...g, teams, worldLeagues: nextWorldLeagues, matches, week: nextWeek, clubSaleList, clubLoanList, freeAgents, coachMarket,
      intlCycle: curCycle,
      phase: nextPhase, breakWeeks: nextBreakWeeks, trust, over,
      profile: nextProfile, countryPoints: nextCountryPoints, seasonCoeffHistory: nextSeasonCoeffHistory, leagueQuotas: nextLeagueQuotas,
      offers: nextOffers, jobOffers: nextJobOffers, academy: nextAcademy,
      usedBoardRequestsWindow: nextWinKey,
      usedBoardRequests: nextWinKey !== prevWinKey ? {} : (g.usedBoardRequests || {}),
      overReason: over ? 'trust' : g.overReason,
      news: [...news.reverse(), ...g.news].slice(0, 60),
    };

    const oppMoves = simulateOpponentTransfers(baseState);
    if (oppMoves.length) baseState.news = [...oppMoves, ...baseState.news].slice(0, 60);

    const finalState = enteringWinterStart || enteringWinterBreak ? applyAgreedFutureTransfers(baseState, 'winter').game : baseState;
    setG(finalState);
    setHint(''); setMsg('');
    if (activeSlot !== null) {
      void saveToSlot(activeSlot, finalState);
    }
  };

  const handleLiveComplete = (res: LiveResult) => {
    if (!live) return;
    const session = live;
    setLive(null);
    if (session.kind === 'euro') commitEuro(session, res);
    else if (session.kind === 'cup') commitCup(session, res);
    else commitLeague(session, res);
  };

  const newSeason = (opts?: { renewed?: boolean }) => {
    const league = LEAGUES.find((l) => l.id === g.leagueId) || LEAGUES[0];
    const upcomingSeason = g.season + 1;
    const savedCoeffHistory: Record<number, Record<string, number>> = {
      ...(g.seasonCoeffHistory || {}),
      ...(g.season === 1 && Object.values(g.countryPoints || {}).some((v) => v > 0) && !g.seasonCoeffHistory?.[1]
        ? { 1: { ...g.countryPoints } }
        : {}),
    };
    const nextSeasonQuotaMap = computeNextSeasonQuotas(upcomingSeason, savedCoeffHistory, g.leagueQuotas);
    const nextQuotaForMyLeague = nextSeasonQuotaMap[league.id] ?? { ucl: league.ucl, uel: league.uel, uecl: league.uecl };

    const table = buildTable(g.teams, g.matches);
    const posMe = Math.max(1, table.findIndex((r) => r.teamId === g.teamId) + 1);
    const exp = expectedRank(g.teams, g.teamId!);
    const meCurrent = g.teams.find((x) => x.id === g.teamId) || g.teams[0];

    const targetEval = evaluateSeasonTargetOutcome(
      league,
      meCurrent,
      posMe,
      nextQuotaForMyLeague,
      g.cup,
      g.euro,
      g.trust
    );

    const pairedPair = SIX_LEAGUE_PAIRS.find(([a, b]) => a === league.id || b === league.id);
    const isTopOfSixPair = !!pairedPair && pairedPair[0] === league.id;
    const isBottomOfSixPair = !!pairedPair && pairedPair[1] === league.id;
    const swapCount = pairedPair ? 3 : 0;

    const sixTransitions = computeSixLeaguePairTransitions(g, table);
    const relRows = swapCount > 0 && isTopOfSixPair ? table.slice(-swapCount) : [];
    const relIds = new Set(relRows.map((r) => r.teamId));
    if (relIds.has(g.teamId!)) {
      const rescueJobs = g.jobOffers.length
        ? g.jobOffers
        : generateJobOffers({ ...g.profile, rep: Math.max(15, g.profile.rep - 5) }, league.id, meCurrent.name, 2, nextSeasonQuotaMap, true, 0, lang);
      const relegatedGame: Game = {
        ...g,
        leagueQuotas: nextSeasonQuotaMap,
        seasonCoeffHistory: savedCoeffHistory,
        trust: clamp(g.trust + targetEval.trustDelta, 0, 100),
        over: true,
        overReason: 'relegated',
        jobOffers: rescueJobs,
        news: [`${meCurrent.name} — ${targetEval.summary}`, ...g.news].slice(0, 60),
      };
      setG(relegatedGame);
      if (activeSlot !== null) void saveToSlot(activeSlot, relegatedGame);
      return;
    }

    const wonLeague = posMe === 1;
    const wonCup = !!g.cup?.champion;
    const wonEuro = !!g.euro?.champion;
    const trophyCount = (wonLeague ? 1 : 0) + (wonCup ? 1 : 0) + (wonEuro ? 1 : 0);

    const delta = clamp((exp - posMe) * 3, -20, 25) + (wonLeague ? 15 : 0) + (trophyCount >= 2 ? 10 : 0) + targetEval.trustDelta;
    const trust = clamp(g.trust + delta, 0, 100);
    const over = trust <= 0 || targetEval.shouldFire;
    if (!over && opts?.renewed !== true) {
      const tRank0 = computeTeamSeasonTarget(league, { name: meCurrent.name, rating: meCurrent.rating }, nextQuotaForMyLeague).targetRank;
      const grade0 = computeSeasonGrade(posMe, tRank0, wonCup, wonEuro);
      if (grade0 === 'A' || grade0 === 'B' || grade0 === 'C') {
        setRenewal({ grade: grade0, pos: posMe, summary: targetEval.summary, trust: Math.round(trust), promoted: isBottomOfSixPair && posMe <= 3 });
        return;
      }
    }
    const prize = Math.round((g.teams.length - posMe) * 1.2 + (wonLeague ? 20 : 0)) + 15;

    const expiredPlayersToFree: Player[] = [];
    const coachLevelUps: string[] = [];
    const newlyRetiredRecords: RetiredRegenEntry[] = [];

    const movingIds = new Set<string>(
      swapCount > 0
        ? (isTopOfSixPair ? table.slice(-swapCount) : isBottomOfSixPair ? table.slice(0, swapCount) : []).map((r) => r.teamId)
        : []
    );

    const promotedMe = !over && isBottomOfSixPair && movingIds.has(g.teamId!);
    const survivors = g.teams
      .filter((tm) => !movingIds.has(tm.id) || (promotedMe && tm.id === g.teamId))
      .map((tm) => {
        const isMe = tm.id === g.teamId;
        let nextStaff = tm.staff;
        if (isMe && tm.staff) {
          const updatedStaff: Partial<Record<CoachRole, StaffCoach>> = {};
          (Object.keys(tm.staff) as CoachRole[]).forEach((rk) => {
            const c = tm.staff?.[rk];
            if (!c) return;
            const nextYears = (c.yearsAtClub || 0) + 1;
            const gainedStar = nextYears % 3 === 0 && c.stars < 5;
            const nextStars = gainedStar ? c.stars + 1 : c.stars;
            if (gainedStar) coachLevelUps.push(tNews(lang, 'staff_hire', { name: c.name, stars: starStr(nextStars) }));
            updatedStaff[rk] = { ...c, age: c.age + 1, yearsAtClub: nextYears, stars: nextStars };
          });
          nextStaff = updatedStaff;
        }

        const activePlayers = isMe
          ? tm.players.filter((p) => {
              if (p.loanStatus === 'loaned_in') return false;
              if (p.retiring || p.age >= 36) {
                newlyRetiredRecords.push({
                  name: p.name,
                  pos: p.pos,
                  pos2: p.pos2 ?? null,
                  height: p.height || 180,
                  weight: p.weight || 75,
                  foot: p.foot || 'Sağ',
                  nationKey: p.nationKey,
                  clubName: tm.name,
                  peakRating: clamp(Math.max(p.rating, p.pot ?? p.rating), 50, 97),
                  dueSeason: g.season + 2,
                });
                return false;
              }
              if (p.contract <= 1) {
                expiredPlayersToFree.push({
                  ...p, id: `fa-${uid()}`, contract: 2, morale: 75, form: 5, inj: 0, yellows: 0, reds: 0, susp: 0,
                  goals: 0, assists: 0, apps: 0, euGoals: 0, euAssists: 0, euApps: 0, cupGoals: 0, cupAssists: 0, cupApps: 0,
                  forSale: false, forLoan: false, loanStatus: 'none', sellLockSeason: undefined,
                });
                return false;
              }
              return true;
            })
          : tm.players.filter((p) => {
              if (p.retiring || p.age >= 36) {
                newlyRetiredRecords.push({
                  name: p.name,
                  pos: p.pos,
                  pos2: p.pos2 ?? null,
                  height: p.height || 180,
                  weight: p.weight || 75,
                  foot: p.foot || 'Sağ',
                  nationKey: p.nationKey,
                  clubName: tm.name,
                  peakRating: clamp(Math.max(p.rating, p.pot ?? p.rating), 50, 97),
                  dueSeason: g.season + 2,
                });
                return false;
              }
              return true;
            });

        const players = activePlayers.map((p) => {
          const age = p.age + 1;
          const pot = p.pot ?? (age <= 23 ? clamp(p.rating + 4, p.rating, 88) : p.rating);
          let rating = p.rating;
          let prog = p.devProgress ?? 0;
          if (age <= 24 && rating < pot) {
            prog += rnd(15, 45);
            if (prog >= 100 && rating < pot) { rating += 1; prog = +(prog - 100).toFixed(2); }
          } else if (age > 29) {
            rating = clamp(rating - rnd(0, 2), 35, 95);
          }
          rating = clamp(rating, 35, 95);
          const retiring = isMe && age >= 36;
          const nextContract = isMe ? Math.max(1, p.contract - 1) : p.contract <= 1 ? rnd(2, 4) : p.contract - 1;
          return {
            ...p, age, rating, devProgress: +clamp(prog, 0, 99.9).toFixed(2),
            form: 5, morale: 70, inj: 0, yellows: 0, reds: 0, susp: 0,
            goals: 0, assists: 0, apps: 0, euGoals: 0, euAssists: 0, euApps: 0, cupGoals: 0, cupAssists: 0, cupApps: 0,
            val: valueOf(rating, age), wage: isMe ? p.wage : wageOf(rating), contract: nextContract,
            retiring, forSale: false, forLoan: false, sellLockSeason: undefined,
          };
        });

        const xi = buildXI(players, tm.formation);
        const topAvg = xi.length ? xi.reduce((sum, id) => sum + (players.find((p) => p.id === id)?.rating || tm.rating), 0) / xi.length : tm.rating;
        const budget = isMe ? +(tm.budget + prize).toFixed(1) : tm.budget;
        const targetSpec = computeTeamSeasonTarget(league, { name: tm.name, rating: Math.round(topAvg) }, nextQuotaForMyLeague);
        return {
          ...tm,
          rating: Math.round(topAvg),
          players,
          budget,
          xi,
          staff: nextStaff,
          setPieces: hydrateSetPieces(tm.setPieces, players),
          boardGoal: `${tSeasonTargetLabel(lang, targetSpec)} (#${targetSpec.targetRank})`,
        };
      });

    if (promotedMe && pairedPair) {
      const myProg = survivors.find((x) => x.id === g.teamId);
      const topId = pairedPair[0];
      const topLg = LEAGUES.find((l) => l.id === topId);
      const topSeeds = sixTransitions.leagueSeedsById[topId] || [];
      const idxTop = myProg ? topSeeds.findIndex((sd) => sd.name === myProg.name) : -1;
      if (myProg && topLg && idxTop >= 0) {
        const gradeUp = computeSeasonGrade(posMe, computeTeamSeasonTarget(league, { name: meCurrent.name, rating: meCurrent.rating }, nextQuotaForMyLeague).targetRank, wonCup, wonEuro);
        const upNews = lang === 'tr'
          ? `🎉 ${myProg.name} ${tLeagueName(lang, topLg)}'e yükseldi! (Sezon notu ${gradeUp})`
          : `🎉 ${myProg.name} are promoted to the ${tLeagueName(lang, topLg)}! (Season grade ${gradeUp})`;
        startGame(topId, idxTop, nextSeasonQuotaMap, emptyCountryPoints(), {
          profile: { ...g.profile, lastGrade: gradeUp },
          season: upcomingSeason,
          intlCycle: hydrateIntlCycle(g.intlCycle, g.season),
          history: [`S${g.season} (${myProg.name}): #${posMe} • ${upNews}`, ...g.history],
          seasonCoeffHistory: savedCoeffHistory,
          seedOverrides: sixTransitions.leagueSeedsById,
          keepTeam: myProg,
          noEuro: true,
          news: [upNews],
        });
        setDetailId(null);
        setTab('ana');
        return;
      }
    }

    (g.worldTeams || []).forEach((wt) => {
      if (g.teams.some((gt) => gt.id === wt.id)) return;
      for (const p of wt.players) {
        if (p.retiring || p.age >= 36) {
          newlyRetiredRecords.push({
            name: p.name,
            pos: p.pos,
            pos2: p.pos2 ?? null,
            height: p.height || 180,
            weight: p.weight || 75,
            foot: p.foot || 'Sağ',
            nationKey: p.nationKey,
            clubName: wt.name,
            peakRating: clamp(Math.max(p.rating, p.pot ?? p.rating), 50, 97),
            dueSeason: g.season + 2,
          });
        }
      }
    });

    const currentPool = [...g.pool];
    const promotedSeeds: TeamSeed[] = swapCount > 0
      ? (isTopOfSixPair
          ? (sixTransitions.promotedNamesByLeague[league.id] || []).map((nm) => ({ name: nm, rating: 70 }))
          : (sixTransitions.relegatedNamesByLeague[league.id] || []).map((nm) => sixTransitions.leagueSeedsById[league.id]?.find((sd) => sd.name === nm) || { name: nm, rating: 68 }))
      : [];
    const droppedSeeds: TeamSeed[] = swapCount > 0 && isTopOfSixPair
      ? g.teams
          .filter((tm) => movingIds.has(tm.id))
          .map((tm) => ({
            name: tm.name,
            rating: isTopOfSixPair ? clamp(tm.rating - 1, 52, 75) : clamp(tm.rating + 1, 55, 85),
          }))
      : [];
    const nextPool = [...currentPool, ...droppedSeeds];
    const promotedTeams = promotedSeeds.map((seed, i) => generateTeam(`${league.id}-s${upcomingSeason}-p${i}`, seed, league, nextQuotaForMyLeague, lang));
    let nextTeams = [...survivors, ...promotedTeams];
    const myNextTeam = nextTeams.find((x) => x.id === g.teamId) || nextTeams[0];
    const youthStars = myNextTeam.staff?.youth?.stars || 0;

    const curCycle = hydrateIntlCycle(g.intlCycle, g.season);
    const finalsOutcome = runFinalsTournamentIfDue(curCycle, myNextTeam, league.country, g.season, lang);
    if (finalsOutcome.news.length > 0) {
      nextTeams = nextTeams.map((tm) => (tm.id === myNextTeam.id ? { ...tm, players: finalsOutcome.updatedPlayers } : tm));
    }

    let nextCup = cupForRank(nextQuotaForMyLeague, posMe);
    if (wonCup && nextCup !== 'UCL') nextCup = 'UEL';
    if (wonEuro) {
      if (g.euro!.cup === 'UCL' || g.euro!.cup === 'UEL') nextCup = 'UCL';
      else if (g.euro!.cup === 'UECL' && nextCup !== 'UCL') nextCup = 'UEL';
    }
    const nextEuro = nextCup ? createEuro(nextCup, league.id, myNextTeam.id, false, myNextTeam.name, sixTransitions.leagueSeedsById) : null;
    const nextDomCup = createDomesticCup(league, nextTeams, countryCupPool(league, sixTransitions.leagueSeedsById, g.worldTeams), myNextTeam.id);

    const allRegenQueue = [...(g.retiredRegens || []), ...newlyRetiredRecords];
    const dueRegensForClub = allRegenQueue.filter((r) => r.dueSeason <= upcomingSeason && r.clubName === myNextTeam.name);
    const pendingRegens = allRegenQueue.filter((r) => r.dueSeason > upcomingSeason);

    const turning20: Player[] = [];
    const stillUnder20: Player[] = [];
    for (const y of g.academy.youth) {
      const age = y.age + 1;
      const nextProg = (y.devProgress ?? 0) + rnd(20, 45);
      const leveled = (y.pot ? y.rating < y.pot : false) && nextProg >= 100;
      const rating = leveled ? y.rating + 1 : y.rating;
      const agedPlayer: Player = {
        ...y, age, rating, devProgress: leveled ? +(nextProg - 100).toFixed(2) : +clamp(nextProg, 0, 99.9).toFixed(2),
        val: valueOf(rating, age), wage: wageOf(rating),
      };
      if (age >= 20) turning20.push(agedPlayer);
      else stillUnder20.push(agedPlayer);
    }

    const carryPending20 = [...(g.academy.pendingAge20 || []), ...turning20];
    const openSlotsCount = Math.max(0, ACADEMY_CAPACITY - (stillUnder20.length + carryPending20.length));
    const freshYouth: Player[] = [];
    for (let i = 0; i < Math.min(3, openSlotsCount); i++) {
      freshYouth.push(mkYouth(g.academy.level, myNextTeam.rating, youthStars, stillUnder20.length + freshYouth.length));
    }

    let nextYouth = [...stillUnder20, ...freshYouth].slice(0, ACADEMY_CAPACITY);
    for (const rec of dueRegensForClub) {
      const peak = clamp(rec.peakRating || 72, 50, 97);
      const startRating = clamp(Math.round(peak * (73 / 92)), 45, 82);
      const targetPot = clamp(Math.round(peak * (95 / 92)), startRating + 3, 98);
      const regPlayer: Player = {
        id: `reg-${uid()}`,
        name: rec.name,
        pos: rec.pos,
        pos2: rec.pos2 ?? null,
        rating: startRating,
        age: 16,
        pot: targetPot,
        height: rec.height || 180,
        weight: rec.weight || 75,
        foot: rec.foot || 'Sağ',
        nationKey: rec.nationKey,
        form: 6,
        morale: 85,
        inj: 0,
        val: valueOf(startRating, 16),
        goals: 0,
        assists: 0,
        apps: 0,
        euGoals: 0,
        euAssists: 0,
        euApps: 0,
        cupGoals: 0,
        cupAssists: 0,
        cupApps: 0,
        cGoals: 0,
        cAssists: 0,
        cApps: 0,
        intlApps: 0,
        intlGoals: 0,
        intlAssists: 0,
        intlMins: 0,
        wage: wageOf(startRating),
        contract: 3,
        yellows: 0,
        reds: 0,
        susp: 0,
        devProgress: 20,
        forSale: false,
        forLoan: false,
        loanStatus: 'none',
      };
      if (nextYouth.length < ACADEMY_CAPACITY) {
        nextYouth.push(regPlayer);
      } else {
        let lowestIdx = 0;
        for (let idx = 1; idx < nextYouth.length; idx++) {
          if (nextYouth[idx].rating < nextYouth[lowestIdx].rating) lowestIdx = idx;
        }
        nextYouth[lowestIdx] = regPlayer;
      }
    }

    const seasonNews = [
      targetEval.summary,
      ...finalsOutcome.news,
      ...coachLevelUps,
      `S${upcomingSeason} • +${fmt(prize)}`,
      nextCup ? `${tCupName(lang, nextCup)}!` : '',
    ].filter(Boolean);

    const prevOtherWorld = (g.worldTeams || []).filter(
      (wt) => !g.teams.some((gt) => gt.id === wt.id) && !(g.euro?.rivals || []).some((er) => er.id === wt.id)
    );
    const worldPool = [...nextTeams, ...prevOtherWorld, ...(nextEuro?.rivals || []), ...(nextDomCup?.extraTeams || [])];
    const mergedFreeAgents = [...expiredPlayersToFree, ...g.freeAgents].slice(0, 40);

    const seasonTargetRank = computeTeamSeasonTarget(league, { name: meCurrent.name, rating: meCurrent.rating }, nextQuotaForMyLeague).targetRank;
    const seasonGrade = computeSeasonGrade(posMe, seasonTargetRank, wonCup, wonEuro);
    const baseNewSeason: Game = {
      ...g,
      profile: { ...g.profile, lastGrade: seasonGrade },
      teamId: myNextTeam.id,
      teams: nextTeams, worldTeams: worldPool, worldLeagues: createInitialWorldLeagues(worldPool, league.id, sixTransitions.leagueSeedsById),
      retiredRegens: pendingRegens,
      pool: nextPool, euro: nextEuro, cup: nextDomCup,
      intlCycle: finalsOutcome.cycle,
      countryPoints: emptyCountryPoints(),
      seasonCoeffHistory: savedCoeffHistory,
      leagueQuotas: nextSeasonQuotaMap,
      offers: [],
      jobOffers: over
        ? generateJobOffers({ ...g.profile, rep: Math.max(15, g.profile.rep - 5) }, league.id, myNextTeam.name, 2, nextSeasonQuotaMap, true, 0, lang)
        : [],
      academy: { ...g.academy, youth: nextYouth, trainedWeek: -1, pendingAge20: carryPending20 },
      week: 0, season: upcomingSeason, phase: 'summer', breakWeeks: 2,
      usedBoardRequestsWindow: `s${upcomingSeason}-summer`, usedBoardRequests: {},
      trust, over, overReason: over ? 'trust' : undefined,
      matches: generateFixtures(nextTeams.map((x) => x.id)),
      clubSaleList: genClubSaleList(uniqTeamsByName(worldPool), myNextTeam.id),
      clubLoanList: genClubLoanList(uniqTeamsByName(worldPool), myNextTeam.id),
      freeAgents: mergedFreeAgents, coachMarket: genCoachMarket(),
      history: [`S${g.season} (${myNextTeam.name}): #${posMe} • ${lang === 'tr' ? 'Sezon notu' : 'Season grade'} ${seasonGrade} • ${targetEval.summary} • 🏆 ${table[0]?.name || myNextTeam.name}`, ...g.history],
      news: [...seasonNews, ...g.news].slice(0, 60),
    };

    const oppMoves = simulateOpponentTransfers(baseNewSeason, 4);
    if (oppMoves.length) baseNewSeason.news = [...oppMoves, ...baseNewSeason.news].slice(0, 60);

    const readyNewSeason = applyAgreedFutureTransfers(baseNewSeason, 'summer').game;
    setG(readyNewSeason);
    setDetailId(null);
    setTab('lig');
    setLeagueSection('tablo'); setLeagueFixCenter(null);
    if (activeSlot !== null) {
      void saveToSlot(activeSlot, readyNewSeason);
    }
  };

  const leaveClub = () => {
    const lg0 = LEAGUES.find((l) => l.id === g.leagueId) || LEAGUES[0];
    const meNow = g.teams.find((x) => x.id === g.teamId) || g.teams[0];
    const offers = g.jobOffers.length ? g.jobOffers : generateJobOffers(g.profile, lg0.id, meNow.name, 3, g.leagueQuotas, false, 1, lang);
    const ng: Game = { ...g, profile: { ...g.profile, lastGrade: renewal?.grade || g.profile.lastGrade }, jobOffers: offers };
    setG(ng);
    setRenewal(null);
    setLeaveView(true);
  };

  const acceptJobOffer = (job: JobOffer) => {
    setLeaveView(false);
    setRenewal(null);
    const keepQuotas = { ...g.leagueQuotas };
    const keepPoints = { ...g.countryPoints };
    const keepCoeffHistory = { ...(g.seasonCoeffHistory || {}) };
    const keepCycle = hydrateIntlCycle(g.intlCycle, g.season);
    startGame(job.leagueId, job.teamIndex, keepQuotas, keepPoints, {
      profile: g.profile,
      season: g.season + (g.week >= Math.max(1, (g.teams.length - 1) * 2) ? 1 : 0),
      intlCycle: keepCycle,
      history: g.history,
      seasonCoeffHistory: keepCoeffHistory,
    });
  };

  const openFutureOfferModal = (team: Team, player: Player) => {
    setOfferFeedback('');
    setOfferAmount(Math.max(0.5, Math.round(player.val * 10) / 10));
    setOfferModal({ teamId: team.id, teamName: team.name, player });
  };

  const normalizedSearch = normTr(debouncedSearch);
  const hasActiveScoutFilter = normalizedSearch.length > 0 || mpos !== 'ALL' || minRatingFilter > 0 || youthOnlyFilter || minPotFilter > 0 || ageGroupFilter !== 'ALL' || footFilter !== 'ALL';

  const { scorers, assisters } = useMemo(() => {
    if (!g.teamId || tab !== 'lig' || (leagueSection !== 'gol' && leagueSection !== 'asist')) return { scorers: [], assisters: [] };
    const all = g.teams.flatMap((tm) => tm.players.map((p) => ({ ...p, team: tm.name })));
    return {
      scorers: all.filter((p) => p.goals > 0).sort((a, b) => b.goals - a.goals || b.assists - a.assists).slice(0, 15),
      assisters: all.filter((p) => p.assists > 0).sort((a, b) => b.assists - a.assists || b.goals - a.goals).slice(0, 15),
    };
  }, [g.teamId, tab, leagueSection, g.teams]);

  const { euroScorers, euroAssisters } = useMemo(() => {
    if (!g.teamId || tab !== 'avrupa' || !g.euro || (euroSection !== 'gol' && euroSection !== 'asist')) return { euroScorers: [], euroAssisters: [] };
    const meNow = g.teams.find((x) => x.id === g.teamId) || g.teams[0];
    if (!meNow) return { euroScorers: [], euroAssisters: [] };
    const all = [meNow, ...g.euro.rivals].flatMap((tm) => tm.players.map((p) => ({ ...p, team: tm.name })));
    return {
      euroScorers: all.filter((p) => p.euGoals > 0).sort((a, b) => b.euGoals - a.euGoals || b.euAssists - a.euAssists).slice(0, 15),
      euroAssisters: all.filter((p) => p.euAssists > 0).sort((a, b) => b.euAssists - a.euAssists || b.euGoals - a.euGoals).slice(0, 15),
    };
  }, [g.teamId, tab, euroSection, g.euro, g.teams]);

  const { cupScorers, cupAssisters } = useMemo(() => {
    if (!g.teamId || tab !== 'ulusal' || !g.cup || (cupSection !== 'gol' && cupSection !== 'asist')) return { cupScorers: [], cupAssisters: [] };
    const all = [...g.teams, ...g.cup.extraTeams].flatMap((tm) => tm.players.map((p) => ({ ...p, team: tm.name })));
    return {
      cupScorers: all.filter((p) => p.cupGoals > 0).sort((a, b) => b.cupGoals - a.cupGoals || b.cupAssists - a.cupAssists).slice(0, 15),
      cupAssisters: all.filter((p) => p.cupAssists > 0).sort((a, b) => b.cupAssists - a.cupAssists || b.cupGoals - a.cupGoals).slice(0, 15),
    };
  }, [g.teamId, tab, cupSection, g.cup, g.teams]);

  const allWorldTeamsForSearch: Team[] = useMemo(() => {
    if (!g.teamId || tab !== 'transfer') return [];
    return uniqTeamsByName([
      ...g.teams,
      ...(g.worldTeams || []),
      ...(g.euro?.rivals || []),
      ...(g.cup?.extraTeams || []),
    ]);
  }, [g.teamId, tab, g.teams, g.worldTeams, g.euro, g.cup]);

  const { filteredAllPlayers, filteredSaleList, filteredLoanList, filteredFreeAgents, globalTeams } = useMemo(() => {
    if (!g.teamId || tab !== 'transfer') {
      return { filteredAllPlayers: [], filteredSaleList: [], filteredLoanList: [], filteredFreeAgents: [], globalTeams: [] };
    }
    const matches = (p: Player, clubName?: string) => {
      if (mpos !== 'ALL' && p.pos !== mpos && p.pos2 !== mpos) return false;
      if (minRatingFilter > 0 && p.rating < minRatingFilter) return false;
      if (youthOnlyFilter && p.age > 23) return false;
      if (minPotFilter > 0 && (p.pot ?? p.rating) < minPotFilter) return false;
      if (ageGroupFilter === 'U21' && p.age > 21) return false;
      if (ageGroupFilter === 'PRIME' && (p.age < 22 || p.age > 28)) return false;
      if (ageGroupFilter === 'VET' && p.age < 29) return false;
      if (footFilter !== 'ALL' && (p.foot || 'Sağ') !== footFilter) return false;
      if (!normalizedSearch) return true;
      return normTr(`${p.name} ${p.pos} ${tPos(lang, p.pos)} ${p.pos2 || ''} ${tPosName(lang, p.pos)} ${clubName || ''}`).includes(normalizedSearch);
    };
    const sortList = <T,>(arr: T[], getP: (item: T) => Player): T[] =>
      [...arr].sort((a, b) => {
        const pa = getP(a), pb = getP(b);
        if (sortBy === 'pot') return (pb.pot ?? pb.rating) - (pa.pot ?? pa.rating) || pb.rating - pa.rating;
        if (sortBy === 'age') return pa.age - pb.age || (pb.pot ?? pb.rating) - (pa.pot ?? pa.rating);
        if (sortBy === 'val') return pa.val - pb.val || pb.rating - pa.rating;
        return pb.rating - pa.rating || (pb.pot ?? pb.rating) - (pa.pot ?? pa.rating);
      });

    const pool = [
      ...allWorldTeamsForSearch.flatMap((tm) => tm.players.map((p) => ({ player: p, teamId: tm.id as string | null, teamName: tm.name, isMine: tm.id === g.teamId, isFreeAgent: false }))),
      ...g.freeAgents.map((p) => ({ player: p, teamId: null as string | null, teamName: trText(lang, 'trFree'), isMine: false, isFreeAgent: true })),
    ];

    return {
      filteredAllPlayers: sortList(pool.filter((entry) => matches(entry.player, entry.teamName)), (x) => x.player),
      filteredSaleList: sortList(g.clubSaleList.filter((item) => matches(item.player, item.clubName)), (x) => x.player),
      filteredLoanList: sortList(g.clubLoanList.filter((item) => matches(item.player, item.clubName)), (x) => x.player),
      filteredFreeAgents: sortList(g.freeAgents.filter((p) => matches(p, trText(lang, 'trFree'))), (x) => x),
      globalTeams: normalizedSearch.length > 0 ? allWorldTeamsForSearch.filter((tm) => normTr(`${tm.name} ${tm.formation} ${tm.style}`).includes(normalizedSearch)) : [],
    };
  }, [g.teamId, tab, allWorldTeamsForSearch, g.freeAgents, g.clubSaleList, g.clubLoanList, lang, mpos, minRatingFilter, youthOnlyFilter, minPotFilter, ageGroupFilter, footFilter, normalizedSearch, sortBy]);

  if (!loaded || !introDone) {
    return <IntroSplashScreen />;
  }

  if (squadSync) {
    return <SquadSyncScreen lang={lang} />;
  }

  if (screen === 'lang') {
    return <LanguageSelectScreen currentLang={lang} onSelect={chooseLanguage} />;
  }

  if (screen === 'theme') {
    return (
      <ThemeSelectScreen
        lang={lang}
        current={themeMode}
        onPick={chooseTheme}
        onBack={() => setScreen('lang')}
        onContinue={() => setScreen('profile')}
      />
    );
  }

  if (screen === 'profile') {
    return (
      <CareerProfileScreen
        lang={lang}
        identity={careerIdentity}
        onChangeIdentity={setCareerIdentity}
        onBackToLang={() => setScreen('theme')}
        onContinue={confirmCareerProfile}
      />
    );
  }

  if (screen === 'menu') {
    const filledSlots = slots.filter((x): x is SlotSummary => !!x);
    const latest = [...filledSlots].sort((a, b) => b.savedAt - a.savedAt)[0];
    const activeLangMeta = LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0];
    const managerNameDisplay = `${careerIdentity.firstName} ${careerIdentity.lastName}`.trim();
    const slotLeagueLabel = (info: SlotSummary) => {
      const lg = LEAGUES.find((l) => l.id === info.leagueId);
      return lg ? tLeagueName(lang, lg) : info.leagueName;
    };

    return (
      <SafeAreaView style={s.root}>
        <ScrollView contentContainerStyle={{ paddingBottom: 36 }} keyboardShouldPersistTaps="handled">
          <View style={s.hero}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <Image source={FTL_LOGO} style={{ width: 48, height: 48, borderRadius: 10 }} resizeMode="cover" />
              <Text style={[s.heroTitle, { marginBottom: 0, flex: 1 }]}>FOOTBALL TEAM LEADER</Text>
              <Pressable onPress={() => chooseTheme(themeMode === 'dark' ? 'light' : 'dark')} style={s.miniGhost}>
                <Text style={[s.text, { fontSize: 13, fontWeight: '700' }]}>{themeMode === 'dark' ? '☀️' : '🌙'}</Text>
              </Pressable>
              <Pressable onPress={() => setScreen('lang')} style={s.miniGhost}>
                <Text style={[s.text, { fontSize: 13, fontWeight: '700' }]}>
                  {activeLangMeta.flag} {trText(lang, 'changeLang')}
                </Text>
              </Pressable>
            </View>
            <Text style={[s.dim, { marginTop: 4 }]}>{activeLangMeta.native} • {activeLangMeta.region}</Text>
            {managerNameDisplay ? (
              <Pressable onPress={() => setScreen('profile')} style={{ marginTop: 8, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={{ fontSize: 15 }}>{(COUNTRY_FLAGS[careerIdentity.nationality] || '🏳️')}</Text>
                <Text style={{ color: C.accent, fontWeight: '800', fontSize: 13 }}>
                  {managerNameDisplay} • {careerIdentity.age} • {tCountryName(lang, careerIdentity.nationality)}
                </Text>
              </Pressable>
            ) : null}
          </View>

          {latest && (
            <View style={[s.card, { marginTop: 14, borderColor: C.good }]}>
              <Text style={[s.dim, { color: C.good, fontWeight: '800' }]}>{trText(lang, 'quickContinue')}</Text>
              <View style={{ marginTop: 6 }}>
                <Btn
                  label={`${trText(lang, 'loadBtn')} • ${latest.teamName} (${trText(lang, 'slotWord')} ${latest.slot + 1})`}
                  color={C.good}
                  onPress={() => loadSlot(latest.slot)}
                />
                <Text style={[s.dim, { marginTop: 6, textAlign: 'center' }]}>
                  {slotLeagueLabel(latest)} • S{latest.season} • {Math.min(latest.week + 1, latest.totalWeeks)}/{latest.totalWeeks} • {fmtDate(latest.savedAt)}
                </Text>
              </View>
            </View>
          )}

          <Text style={[s.title, { paddingHorizontal: 16, marginTop: 18, marginBottom: 10 }]}>
            {trText(lang, 'savedSlots')} ({filledSlots.length}/{SLOT_COUNT})
          </Text>

          {SLOT_INDICES.map((idx) => {
            const info = slots[idx];
            const askingDel = confirmDel === idx;
            const isLatest = !!latest && latest.slot === idx;

            if (!info) {
              return (
                <View key={idx} style={[s.card, { marginBottom: 12, borderStyle: 'dashed' }]}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <View>
                      <Text style={s.title}>{trText(lang, 'slotWord')} {idx + 1}</Text>
                      <Text style={s.dim}>{trText(lang, 'emptySlot')}</Text>
                    </View>
                    <Pressable onPress={() => openNewInSlot(idx)} style={[s.mini, { paddingHorizontal: 14, paddingVertical: 9 }]}>
                      <Text style={s.miniText}>{trText(lang, 'newCareer')}</Text>
                    </Pressable>
                  </View>
                </View>
              );
            }

            return (
              <View key={idx} style={[s.card, { marginBottom: 12 }, isLatest && { borderColor: C.good }]}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={[s.dim, { color: C.accent, fontWeight: '700' }]}>
                    {trText(lang, 'slotWord').toUpperCase()} {idx + 1}
                  </Text>
                  <Text style={s.dim}>{fmtDate(info.savedAt)}</Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 6 }}>
                  <TeamShield teamName={info.teamName} size={42} leagueId={info.leagueId} />
                  <View style={{ flex: 1 }}>
                    <Text style={s.title}>{info.teamName}</Text>
                    <Text style={[s.dim, { marginTop: 2 }]}>
                      {slotLeagueLabel(info)} • S{info.season} • {Math.min(info.week + 1, info.totalWeeks)}/{info.totalWeeks}
                    </Text>
                  </View>
                </View>
                <Text style={[s.dim, { marginTop: 6 }]}>
                  #{info.pos} • {fmt(info.budget)}{info.trophies > 0 ? ` • 🏆 ${info.trophies}` : ''}
                </Text>

                {askingDel ? (
                  <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
                    <Pressable onPress={() => deleteSlot(idx)} style={[s.mini, { flex: 1, alignItems: 'center', paddingVertical: 9, backgroundColor: C.warn }]}>
                      <Text style={s.miniText}>{trText(lang, 'confirmDel')}</Text>
                    </Pressable>
                    <Pressable onPress={() => setConfirmDel(null)} style={[s.miniGhost, { flex: 1, alignItems: 'center', paddingVertical: 9 }]}>
                      <Text style={s.text}>{trText(lang, 'cancelBtn')}</Text>
                    </Pressable>
                  </View>
                ) : (
                  <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
                    <Pressable onPress={() => loadSlot(idx)} style={[s.mini, { flex: 2, alignItems: 'center', paddingVertical: 9 }]}>
                      <Text style={s.miniText}>{trText(lang, 'loadBtn')}</Text>
                    </Pressable>
                    <Pressable onPress={() => setConfirmDel(idx)} style={[s.miniGhost, { flex: 1, alignItems: 'center', paddingVertical: 9, borderColor: C.warn }]}>
                      <Text style={{ color: C.warn, fontWeight: '700', fontSize: 13 }}>{trText(lang, 'deleteBtn')}</Text>
                    </Pressable>
                  </View>
                )}
              </View>
            );
          })}
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (live) {
    return <Live session={live} lang={lang} onComplete={handleLiveComplete} />;
  }

  if (!g.leagueId) {
    return (
      <SafeAreaView style={s.root}>
        <Text style={s.h1}>
          {activeSlot !== null ? `${trText(lang, 'slotWord')} ${activeSlot + 1} • ` : ''}{trText(lang, 'chooseLeague')}
        </Text>
        <FlatList
          data={LEAGUES}
          keyExtractor={(l) => l.id}
          contentContainerStyle={{ gap: 10, padding: 16 }}
          renderItem={({ item }) => {
            const q = getLeagueQuota(g, item);
            const totalQuota = q.ucl + q.uel + q.uecl;
            return (
              <Pressable style={[s.card, { flexDirection: 'row', alignItems: 'center', gap: 12 }]} onPress={() => setG({ ...EMPTY, leagueId: item.id })}>
                <CountryFlag country={item.country} />
                <View style={{ flex: 1 }}>
                  <Text style={s.title}>{tLeagueName(lang, item)}</Text>
                  <Text style={s.dim}>
                    {tCountryName(lang, item.country)} • {item.teams.length} • {tLeagueCupName(lang, item)} •{' '}
                    {totalQuota > 0
                      ? `${q.ucl} ${tCupShort(lang, 'UCL')} / ${q.uel} ${tCupShort(lang, 'UEL')} / ${q.uecl} ${tCupShort(lang, 'UECL')}`
                      : `Rel: ${item.rel}`}
                  </Text>
                </View>
              </Pressable>
            );
          }}
        />
        <View style={{ padding: 16 }}><Btn ghost label={trText(lang, 'mainMenu')} onPress={() => setScreen('menu')} /></View>
      </SafeAreaView>
    );
  }

  if (!g.teamId) {
    const league = LEAGUES.find((l) => l.id === g.leagueId) || LEAGUES[0];
    const pendingSquadSeeds = pendingSelect ? getCustomSquadSeeds(pendingSelect.name) || [] : [];
    const leagueQuotasMap = season1LeagueQuotas();
    const activeLeagueQuota = leagueQuotasMap[league.id] || { ucl: league.ucl, uel: league.uel, uecl: league.uecl };

    return (
      <SafeAreaView style={s.root}>
        <Text style={s.h1}>{tLeagueName(lang, league)} • {trText(lang, 'chooseTeam')}</Text>
        {!!msg && <Text style={[s.dim, { color: C.warn, paddingHorizontal: 16, marginBottom: 8, fontWeight: '700' }]}>{msg}</Text>}
        <ScrollView contentContainerStyle={{ gap: 8, padding: 16 }} keyboardShouldPersistTaps="handled">
          {league.teams.map((item, index) => {
            const targetSpec = computeTeamSeasonTarget(league, item, activeLeagueQuota);
            return (
              <Pressable
                key={`${item.name}-${index}`}
                style={[s.card, { marginHorizontal: 0, flexDirection: 'row', alignItems: 'center', gap: 14 }]}
                onPress={() => { setShowPendingSquad(false); setShowExpect(false); setPendingSelect({ leagueId: league.id, index, name: item.name, rating: item.rating }); }}
              >
                <TeamShield teamName={item.name} size={46} leagueId={league.id} />
                <View style={{ flex: 1 }}>
                  <Text style={s.title}>{item.name}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 }}>
                    <StarRating value={teamStarRating(item.rating)} size={13} />
                    <Text style={{ fontSize: 12, color: C.dim }}>👥</Text>
                    <StarRating value={teamFanStars(item.name, item.rating)} size={13} color="#10B981" />
                  </View>
                  <Text style={[s.dim, { fontSize: 11, color: C.accent, marginTop: 2 }]} numberOfLines={1}>
                    {tSeasonTargetLabel(lang, targetSpec)} (#{targetSpec.targetRank})
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
        <View style={{ padding: 16 }}>
          <Btn ghost label={trText(lang, 'backToLeagues')} onPress={() => { setMsg(''); setPendingSelect(null); setG(EMPTY); }} />
        </View>

        <Modal visible={!!pendingSelect} transparent animationType="fade" onRequestClose={() => { setPendingSelect(null); setShowPendingSquad(false); setShowExpect(false); }}>
          <View style={s.modalBg}>
            <Pressable style={StyleSheet.absoluteFill} onPress={() => { setPendingSelect(null); setShowPendingSquad(false); setShowExpect(false); }} />
            {pendingSelect && (
              <View style={[s.modalCard, { maxHeight: '86%' }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 }}>
                  <TeamShield teamName={pendingSelect.name} size={50} leagueId={league.id} />
                  <View style={{ flex: 1 }}>
                    <Text style={[s.title, { fontSize: 19 }]} numberOfLines={1}>{pendingSelect.name}</Text>
                    <Text style={s.dim}>{tLeagueName(lang, league)}</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 }}>
                      <Text style={{ fontSize: 11, color: C.dim, width: 52 }}>{lang === 'tr' ? 'Takım' : 'Team'}</Text>
                      <StarRating value={teamStarRating(pendingSelect.rating)} size={14} />
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 1 }}>
                      <Text style={{ fontSize: 11, color: C.dim, width: 52 }}>{lang === 'tr' ? 'Taraftar' : 'Fans'}</Text>
                      <StarRating value={teamFanStars(pendingSelect.name, pendingSelect.rating)} size={14} color="#10B981" />
                    </View>
                    {(() => {
                      const sp = computeTeamSeasonTarget(league, { name: pendingSelect.name, rating: pendingSelect.rating }, activeLeagueQuota);
                      return (
                        <Text style={[s.dim, { fontSize: 12, color: C.accent, marginTop: 2 }]}>
                          {tSeasonTargetLabel(lang, sp)} (#{sp.targetRank})
                        </Text>
                      );
                    })()}
                  </View>
                </View>

                {!showExpect && showPendingSquad && (
                  <View style={[s.card, { marginHorizontal: 0, marginBottom: 10, backgroundColor: C.bg, height: 250, padding: 8 }]}>
                    {pendingSquadSeeds.length === 0 ? (
                      <Text style={s.dim}>{trText(lang, 'dbNoPlayersYet')}</Text>
                    ) : (
                      <FlatList
                        data={pendingSquadSeeds}
                        keyExtractor={(seed, idx) => `${seed[0]}-${idx}`}
                        initialNumToRender={15}
                        maxToRenderPerBatch={15}
                        windowSize={5}
                        removeClippedSubviews
                        renderItem={({ item: seed, index: idx }) => {
                          const sNat = resolvePlayerNation({ id: `${pendingSelect.name}-${idx}`, name: seed[0], nationKey: seed[9] ?? undefined } as Player, league.country);
                          return (
                            <View style={[s.row, { paddingVertical: 6 }]}>
                              <Text style={[s.cellN, { color: C.accent, width: 42, fontSize: 12, fontWeight: '700' }]}>{tPos(lang, seed[1])}</Text>
                              <Text style={[s.cellName, s.text, { fontSize: 13 }]} numberOfLines={1}>{seed[0]} ({seed[3]}) • {(sNat.flag || '')}</Text>
                              <Text style={[s.cell, s.text, { fontWeight: '700', fontSize: 13 }]}>{seed[2]}</Text>
                            </View>
                          );
                        }}
                      />
                    )}
                  </View>
                )}

                {!showExpect && (
                  <>
                    <Btn ghost label={showPendingSquad ? trText(lang, 'hideSquad') : trText(lang, 'showSquad')} onPress={() => setShowPendingSquad((v) => !v)} />
                    <Btn
                      label={lang === 'tr' ? `${pendingSelect.name} ${trText(lang, 'startWithClub')}` : `${trText(lang, 'startWithClub')} ${pendingSelect.name}`}
                      color={C.good}
                      onPress={() => { setShowPendingSquad(false); setShowExpect(true); }}
                    />
                    <Btn ghost label={trText(lang, 'mainMenu')} onPress={() => { setPendingSelect(null); setShowPendingSquad(false); setShowExpect(false); void goMainMenu(); }} />
                  </>
                )}
                {showExpect && (
                  <>
                    <Text style={[s.title, { fontSize: 16, marginBottom: 6 }]}>{lang === 'tr' ? '📋 Yönetim Beklentileri' : '📋 Board Expectations'}</Text>
                    <Text style={[s.dim, { marginBottom: 8 }]}>
                      {lang === 'tr'
                        ? `${pendingSelect.name} yönetimi bu sezon senden şunları bekliyor:`
                        : `The ${pendingSelect.name} board expects the following from you this season:`}
                    </Text>
                    <ScrollView style={{ maxHeight: 300 }}>
                      {computeBoardExpectations(league, { name: pendingSelect.name, rating: pendingSelect.rating }, activeLeagueQuota, lang).map((it, ix) => (
                        <View key={`${it.title}-${ix}`} style={[s.card, { marginHorizontal: 0, marginBottom: 8, flexDirection: 'row', gap: 10, backgroundColor: C.bg }]}>
                          <Text style={{ fontSize: 22 }}>{it.icon}</Text>
                          <View style={{ flex: 1 }}>
                            <Text style={[s.text, { fontWeight: '800' }]}>{it.title}</Text>
                            <Text style={[s.dim, { marginTop: 2 }]}>{it.detail}</Text>
                            <Text style={{ fontSize: 11, marginTop: 4, fontWeight: '700', color: it.level === 'must' ? C.warn : it.level === 'target' ? C.accent : C.good }}>
                              {it.level === 'must'
                                ? (lang === 'tr' ? 'ZORUNLU' : 'MANDATORY')
                                : it.level === 'target'
                                  ? (lang === 'tr' ? 'HEDEF' : 'TARGET')
                                  : (lang === 'tr' ? 'BONUS' : 'BONUS')}
                            </Text>
                          </View>
                        </View>
                      ))}
                    </ScrollView>
                    <Btn
                      label={lang === 'tr' ? '✅ Beklentileri Kabul Et ve Başla' : '✅ Accept Expectations & Start'}
                      color={C.good}
                      onPress={() => { setShowExpect(false); startGame(pendingSelect.leagueId, pendingSelect.index); }}
                    />
                    <Btn ghost label={lang === 'tr' ? 'Geri' : 'Back'} onPress={() => setShowExpect(false)} />
                    <Btn ghost label={trText(lang, 'mainMenu')} onPress={() => { setPendingSelect(null); setShowPendingSquad(false); setShowExpect(false); void goMainMenu(); }} />
                  </>
                )}
              </View>
            )}
          </View>
        </Modal>
      </SafeAreaView>
    );
  }

  const league = LEAGUES.find((l) => l.id === g.leagueId) || LEAGUES[0];
  const activeQuota = getLeagueQuota(g, league);
  const me = g.teams.find((x) => x.id === g.teamId) || g.teams[0];
  if (!me) {
    return <SafeAreaView style={s.root}><Text style={s.h1}>{trText(lang, 'loading')}</Text></SafeAreaView>;
  }
  const totalWeeks = g.matches.length ? Math.max(...g.matches.map((m) => m.week)) + 1 : Math.max(1, (g.teams.length - 1) * 2);
  const tw = getTransferWindow(g, totalWeeks, lang);
  const winReqUsedMap = syncBoardRequestWindow(g, totalWeeks);
  const wkU = trText(lang, 'wkUnit');
  const mgrStars = computeManagerStars(g.profile);

  const trainingFacLvl = me.trainingFacilityLevel || 1;
  const stadiumFacLvl = me.stadiumLevel || 1;
  const academyUpgradeCost = g.academy.level * 5;
  const trainingUpgradeCost = trainingFacLvl * 5;
  const stadiumUpgradeCost = stadiumFacLvl * 6;
  const pendingAge20List = g.academy.pendingAge20 || [];

  const evaluateBoardApproval = (reqKey: BoardRequestKey, cost: number): { approved: boolean; reason: string } => {
    const rep = g.profile.rep;
    const trust = g.trust;
    const postBudget = me.budget - cost;

    if (reqKey === 'budget') {
      const hasFinancialStrength = me.budget >= 8 || (rep >= 62 && trust >= 55);
      if (trust < 38) return { approved: false, reason: trText(lang, 'boardRejectedTrust') };
      if (!hasFinancialStrength && rep < 52) return { approved: false, reason: trText(lang, 'boardRejectedRep', { req: 52 }) };
      return { approved: true, reason: 'OK' };
    }
    if (postBudget < -4) return { approved: false, reason: trText(lang, 'boardRejectedBudget') };
    if (reqKey === 'stadium' && stadiumFacLvl >= 3 && rep < 58) return { approved: false, reason: trText(lang, 'boardRejectedRep', { req: 58 }) };
    if (reqKey === 'training' && trainingFacLvl >= 4 && rep < 60) return { approved: false, reason: trText(lang, 'boardRejectedRep', { req: 60 }) };
    if (trust < 25) return { approved: false, reason: trText(lang, 'boardRejectedTrust') };
    return { approved: true, reason: 'OK' };
  };

  const handleBoardRequest = (reqKey: BoardRequestKey) => {
    const winKey = currentWindowKey(g, totalWeeks);
    const usedMap = syncBoardRequestWindow(g, totalWeeks);
    if (usedMap[reqKey]) { setMsg(trText(lang, 'boardUsed')); return; }
    const nextUsed = { ...usedMap, [reqKey]: true };

    if (reqKey === 'academy') {
      if (g.academy.level >= 5) return;
      const check = evaluateBoardApproval('academy', academyUpgradeCost);
      if (!check.approved) {
        const nextTrust = clamp(g.trust - 3, 0, 100);
        setG({ ...g, trust: nextTrust, over: nextTrust <= 0, overReason: nextTrust <= 0 ? 'trust' : g.overReason, usedBoardRequestsWindow: winKey, usedBoardRequests: nextUsed });
        setMsg(check.reason); return;
      }
      const nextLvl = g.academy.level + 1;
      setG({ ...g, academy: { ...g.academy, level: nextLvl }, teams: g.teams.map((x) => (x.id === me.id ? { ...x, budget: +(x.budget - academyUpgradeCost).toFixed(1) } : x)), trust: clamp(g.trust + 2, 0, 100), usedBoardRequestsWindow: winKey, usedBoardRequests: nextUsed });
      setMsg(trText(lang, 'boardApprovedLvl', { lvl: nextLvl })); return;
    }

    if (reqKey === 'training') {
      if (trainingFacLvl >= 5) return;
      const check = evaluateBoardApproval('training', trainingUpgradeCost);
      if (!check.approved) {
        const nextTrust = clamp(g.trust - 3, 0, 100);
        setG({ ...g, trust: nextTrust, over: nextTrust <= 0, overReason: nextTrust <= 0 ? 'trust' : g.overReason, usedBoardRequestsWindow: winKey, usedBoardRequests: nextUsed });
        setMsg(check.reason); return;
      }
      const nextLvl = trainingFacLvl + 1;
      setG({ ...g, teams: g.teams.map((x) => (x.id === me.id ? { ...x, trainingFacilityLevel: nextLvl, budget: +(x.budget - trainingUpgradeCost).toFixed(1) } : x)), trust: clamp(g.trust + 2, 0, 100), usedBoardRequestsWindow: winKey, usedBoardRequests: nextUsed });
      setMsg(trText(lang, 'boardApprovedLvl', { lvl: nextLvl })); return;
    }

    if (reqKey === 'stadium') {
      if (stadiumFacLvl >= 5) return;
      const check = evaluateBoardApproval('stadium', stadiumUpgradeCost);
      if (!check.approved) {
        const nextTrust = clamp(g.trust - 3, 0, 100);
        setG({ ...g, trust: nextTrust, over: nextTrust <= 0, overReason: nextTrust <= 0 ? 'trust' : g.overReason, usedBoardRequestsWindow: winKey, usedBoardRequests: nextUsed });
        setMsg(check.reason); return;
      }
      const nextLvl = stadiumFacLvl + 1;
      setG({ ...g, teams: g.teams.map((x) => (x.id === me.id ? { ...x, stadiumLevel: nextLvl, budget: +(x.budget - stadiumUpgradeCost).toFixed(1) } : x)), trust: clamp(g.trust + 3, 0, 100), usedBoardRequestsWindow: winKey, usedBoardRequests: nextUsed });
      setMsg(trText(lang, 'boardApprovedLvl', { lvl: nextLvl })); return;
    }

    const reqAmount = g.profile.rep >= 68 && g.trust >= 60 ? 12.0 : 6.0;
    const check = evaluateBoardApproval('budget', 0);
    if (!check.approved) {
      const nextTrust = clamp(g.trust - 4, 0, 100);
      setG({ ...g, trust: nextTrust, over: nextTrust <= 0, overReason: nextTrust <= 0 ? 'trust' : g.overReason, usedBoardRequestsWindow: winKey, usedBoardRequests: nextUsed });
      setMsg(check.reason); return;
    }

    setG({ ...g, teams: g.teams.map((x) => (x.id === me.id ? { ...x, budget: +(x.budget + reqAmount).toFixed(1) } : x)), trust: clamp(g.trust - 2, 0, 100), usedBoardRequestsWindow: winKey, usedBoardRequests: nextUsed });
    setMsg(trText(lang, 'boardBudgetAdded', { amt: fmt(reqAmount) }));
  };

  const promoteAge20ToFirstTeam = (p: Player) => {
    if (me.players.length >= 35) return;
    setG({
      ...g,
      academy: { ...g.academy, pendingAge20: (g.academy.pendingAge20 || []).filter((x) => x.id !== p.id) },
      teams: g.teams.map((tm) => (tm.id === me.id ? { ...tm, players: [...tm.players, { ...p, morale: 85, contract: 3, forSale: false, forLoan: false, loanStatus: 'none', sellLockSeason: g.season }] } : tm)),
    });
  };

  const releaseAge20ToFree = (p: Player) => {
    const freed: Player = { ...p, id: `fa-${uid()}`, contract: 2, morale: 75, forSale: false, forLoan: false, loanStatus: 'none' };
    setG({
      ...g,
      freeAgents: [freed, ...g.freeAgents].slice(0, 40),
      academy: { ...g.academy, pendingAge20: (g.academy.pendingAge20 || []).filter((x) => x.id !== p.id) },
    });
  };

  const sendSquadPlayerToAcademy = (p: Player) => {
    if (p.age >= 20 || p.loanStatus !== 'none') return;
    if (g.academy.youth.length + (g.academy.pendingAge20?.length || 0) >= ACADEMY_CAPACITY) return;
    const rolledPot = Math.max(p.pot ?? p.rating + 3, rollAcademyPot(g.academy.level, g.academy.youth.length, p.rating));
    const moved: Player = { ...p, pot: rolledPot, forSale: false, forLoan: false, morale: 82 };
    setG({
      ...g,
      offers: g.offers.filter((o) => o.playerId !== p.id),
      academy: { ...g.academy, youth: [...g.academy.youth, moved] },
      teams: g.teams.map((tm) => (tm.id === me.id ? { ...tm, players: tm.players.filter((pl) => pl.id !== p.id), xi: tm.xi.filter((id) => id !== p.id) } : tm)),
    });
    if (detailId === p.id) setDetailId(null);
  };

  const submitFutureOffer = () => {
    if (!offerModal || !g.teamId) return;
    const { teamId, teamName, player } = offerModal;
    const meNow = g.teams.find((x) => x.id === g.teamId)!;
    if (meNow.players.length + g.futureTransfers.length >= 35) { setOfferFeedback('35/35'); return; }
    const askPrice = Math.max(0.5, Math.round(player.val * 1.05 * 10) / 10);
    const clubAccepts = offerAmount >= askPrice || (offerAmount >= player.val * 0.9 && Math.random() < 0.65);
    if (!clubAccepts) { setOfferFeedback(`${teamName}: ~${fmt(askPrice)}`); return; }
    const playerAgrees = Math.random() < clamp(0.68 + (g.profile.rep - 50) * 0.004 + clamp((offerAmount - askPrice) * 0.08, -0.15, 0.25), 0.35, 0.95);
    if (!playerAgrees) { setOfferFeedback(`${player.name} ✗`); return; }

    const agreedSeason = tw.open ? g.season : g.season + 1;
    const newFuture: FutureTransfer = { id: `fut-${uid()}`, sourceTeamId: teamId, sourceTeamName: teamName, player: { ...player }, fee: +offerAmount.toFixed(1), agreedSeason };
    const trustImpact = player.rating >= meNow.rating + 3 ? 2 : offerAmount > meNow.budget * 0.6 ? -2 : 1;
    const nextTrust = clamp(g.trust + trustImpact, 0, 100);
    setG({
      ...g, trust: nextTrust, over: nextTrust <= 0, overReason: nextTrust <= 0 ? 'trust' : g.overReason,
      futureTransfers: [newFuture, ...g.futureTransfers],
      news: [tNews(lang, 'future_deal', { player: player.name, club: teamName, amount: fmt(offerAmount) }), ...g.news].slice(0, 60),
    });
    setOfferModal(null);
  };

  if (g.over || leaveView) {
    const rescueJobs = g.jobOffers.length
      ? g.jobOffers
      : generateJobOffers({ ...g.profile, rep: Math.max(15, g.profile.rep - 5) }, league.id, me.name, 2, g.leagueQuotas, true, 0, lang);
    return (
      <SafeAreaView style={s.root}>
        <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
          <Text style={s.h1}>{!g.over ? (lang === 'tr' ? 'Takımdan Ayrıl' : 'Leave the Club') : g.overReason === 'relegated' ? 'Relegated' : 'Dismissed'}</Text>
          <View style={s.card}>
            <Text style={s.text}>{me.name}</Text>
            <Text style={[s.dim, { marginTop: 8 }]}>
              {starStr(mgrStars)} ({mgrStars.toFixed(1)}★) • {g.profile.played}M • {g.profile.w}W {g.profile.d}D {g.profile.l}L • 🏆 {g.profile.trophies.length}
            </Text>
          </View>
          {rescueJobs.map((job) => (
            <View key={job.id} style={[s.card, { marginTop: 10 }]}>
              <Text style={[s.dim, { color: C.good, fontWeight: '700' }]}>{job.leagueName} • {job.country}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Text style={s.title}>{job.teamName}</Text><StarRating value={teamStarRating(job.rating)} size={12} /></View>
              <Text style={s.dim}>{fmt(job.budget)} • {job.cupNote}</Text>
              <Btn label={`${trText(lang, 'careerAcceptJob')} • ${job.teamName}`} color={C.good} onPress={() => acceptJobOffer(job)} />
            </View>
          ))}
          <View style={{ paddingHorizontal: 16, marginTop: 8 }}>
            {!g.over ? <Btn color={C.good} label={lang === 'tr' ? `Vazgeç, ${me.name} ile devam et` : `Cancel, stay at ${me.name}`} onPress={() => setLeaveView(false)} /> : null}
            <Btn ghost label={trText(lang, 'mainMenu')} onPress={goMainMenu} />
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  const table = buildTable(g.teams, g.matches);
  const inIntlBreak = g.phase === 'intl_break';
  const inBreak = (g.phase === 'summer' || g.phase === 'winter') && (g.breakWeeks ?? 0) > 0;
  const finished = g.week >= totalWeeks;
  const nameOf = (id: string) =>
    g.teams.find((x) => x.id === id)?.name || (g.worldTeams || []).find((x) => x.id === id)?.name || g.euro?.rivals.find((r) => r.id === id)?.name || g.cup?.extraTeams.find((x) => x.id === id)?.name || '?';
  const findAnyTeam = (id: string | null): Team | null =>
    !id ? null : g.teams.find((x) => x.id === id) || (g.worldTeams || []).find((x) => x.id === id) || g.euro?.rivals.find((r) => r.id === id) || g.cup?.extraTeams.find((x) => x.id === id) || null;

  const inspectedTeam = findAnyTeam(inspectTeamId);
  const analysisTeam = findAnyTeam(analysisTeamId);
  const next = g.matches.find((m) => m.week === g.week && (m.home === me.id || m.away === me.id));
  const opp = next ? g.teams.find((x) => x.id === (next.home === me.id ? next.away : next.home)) : undefined;
  const pos = Math.max(1, table.findIndex((r) => r.teamId === me.id) + 1);
  const exp = expectedRank(g.teams, me.id);
  const problem = xiProblem(me, lang);
  const slotsNeeded = slotsFor(me.formation);
  const assignedXI = assignSlots(lineup(me), me.formation);
  const assignedById = new Map<string, SlotFit>();
  assignedXI.forEach((sl) => { if (sl.player) assignedById.set(sl.player.id, sl); });

  const loanedOutCount = me.players.filter((p) => p.loanStatus === 'loaned_out').length;
  const loanedInCount = me.players.filter((p) => p.loanStatus === 'loaned_in').length;
  const saleListedCount = me.players.filter((p) => p.forSale).length;
  const loanListedCount = me.players.filter((p) => p.forLoan).length;
  const retiringPlayers = me.players.filter((p) => p.retiring);
  const expiringPlayers = me.players.filter((p) => !p.retiring && p.loanStatus !== 'loaned_in' && p.contract <= 1);
  const myWageBill = totalWeeklyWage(me.players, me.staff);
  const detailPlayer = detailId ? me.players.find((p) => p.id === detailId) || null : null;
  const detailNat = detailPlayer ? resolvePlayerNation(detailPlayer, league.country) : null;

  const pendingEuro: Match | undefined = !inBreak && !inIntlBreak && g.euro && !g.euro.eliminated
    ? [...g.euro.leagueMatches, ...g.euro.knockout].find((m) => m.week === g.week && m.hg === undefined && (m.home === me.id || m.away === me.id))
    : undefined;
  const euroOpp = pendingEuro ? g.euro!.rivals.find((r) => r.id === (pendingEuro.home === me.id ? pendingEuro.away : pendingEuro.home)) : undefined;

  const pendingCup: Match | undefined = !inBreak && !inIntlBreak && !pendingEuro && g.cup && !g.cup.eliminated
    ? g.cup.matches.find((m) => m.week === g.week && m.hg === undefined)
    : undefined;
  const cupOpp = pendingCup
    ? (g.teams.find((x) => x.id === (pendingCup.home === me.id ? pendingCup.away : pendingCup.home)) || g.cup!.extraTeams.find((x) => x.id === (pendingCup.home === me.id ? pendingCup.away : pendingCup.home)))
    : undefined;

  const currentMatchOppId: string | null = pendingEuro
    ? (pendingEuro.home === me.id ? pendingEuro.away : pendingEuro.home)
    : pendingCup
      ? (pendingCup.home === me.id ? pendingCup.away : pendingCup.home)
      : opp?.id ?? null;

  const zoneColor = (rank: number): string | undefined => {
    if (rank <= activeQuota.ucl) return CUP_META.UCL.color;
    if (rank <= activeQuota.ucl + activeQuota.uel) return CUP_META.UEL.color;
    if (rank <= activeQuota.ucl + activeQuota.uel + activeQuota.uecl) return CUP_META.UECL.color;
    if (rank > table.length - league.rel) return C.warn;
    return undefined;
  };

  const formOf = (id: string) =>
    g.matches.filter((m) => m.hg !== undefined && (m.home === id || m.away === id)).slice(-5)
      .map((m) => { const my = m.home === id ? m.hg! : m.ag!; const op = m.home === id ? m.ag! : m.hg!; return my > op ? 'W' : my < op ? 'L' : 'D'; }).join(' ');

  const changeFormation = (f: string) => { updateMe({ formation: f, xi: buildXI(me.players, f) }); setHint(''); };

  const toggle = (p: Player) => {
    if (me.xi.includes(p.id)) { updateMe({ xi: me.xi.filter((id) => id !== p.id) }); setHint(''); return; }
    if (p.loanStatus === 'loaned_out' || p.inj > 0 || p.susp > 0) { setHint(`${p.name} ✗`); return; }
    const currentXi = lineup(me);
    if (currentXi.length >= 11) { setHint('11/11'); return; }
    const nextPlayers = [...currentXi, p];
    const slot = assignSlots(nextPlayers, me.formation).find((sl) => sl.player?.id === p.id);
    updateMe({ xi: nextPlayers.map((x) => x.id) });
    if (slot?.fit === 'sec') setHint(`${p.name} (${tPos(lang, slot.slotPos)}) -3`);
    else if (slot?.fit === 'out') setHint(`${p.name} (${tPos(lang, slot.slotPos)}) -${fitPenalty(p, slot.slotPos)}`);
    else setHint('');
  };

  const toggleSetPieceOrder = (role: SetPieceRole, playerId: string) => {
    const meta = SET_PIECE_META.find((x) => x.key === role)!;
    const curList = me.setPieces?.[role] || [];
    const nextList = curList.includes(playerId)
      ? curList.filter((id) => id !== playerId)
      : curList.length >= meta.maxSlots
        ? [...curList.slice(0, meta.maxSlots - 1), playerId]
        : [...curList, playerId];
    updateMe({ setPieces: { ...me.setPieces, [role]: nextList } });
  };

  const autoFillSetPieces = () => { updateMe({ setPieces: defaultSetPiecesForSquad(me.players) }); setHint('✓'); };

  const hireCoach = (coach: StaffCoach) => {
    if (me.budget < coach.fee) return;
    setG({
      ...g,
      coachMarket: g.coachMarket.filter((c) => c.id !== coach.id),
      teams: g.teams.map((tm) => (tm.id === me.id ? { ...tm, budget: +(tm.budget - coach.fee).toFixed(1), staff: { ...(tm.staff || {}), [coach.role]: { ...coach, yearsAtClub: 0 } } } : tm)),
      news: [tNews(lang, 'staff_hire', { name: coach.name, stars: starStr(coach.stars) }), ...g.news].slice(0, 60),
    });
  };

  const dismissCoach = (role: CoachRole) => {
    const current = me.staff?.[role];
    if (!current) return;
    const nextStaff = { ...(me.staff || {}) };
    delete nextStaff[role];
    updateMe({ staff: nextStaff });
  };

  const releasePlayerToFree = (p: Player) => {
    if (p.loanStatus !== 'none') return;
    const freed: Player = { ...p, id: `fa-${uid()}`, contract: 2, morale: 75, form: 5, inj: 0, yellows: 0, reds: 0, susp: 0, forSale: false, forLoan: false, loanStatus: 'none', sellLockSeason: undefined };
    setG({
      ...g, freeAgents: [freed, ...g.freeAgents], offers: g.offers.filter((o) => o.playerId !== p.id),
      teams: g.teams.map((tm) => (tm.id === me.id ? { ...tm, players: tm.players.filter((pl) => pl.id !== p.id), xi: tm.xi.filter((id) => id !== p.id) } : tm)),
    });
    if (detailId === p.id) setDetailId(null);
  };

  const toggleSaleList = (p: Player) => {
    if (p.loanStatus !== 'none' || p.retiring || p.sellLockSeason === g.season) return;
    const nextForSale = !p.forSale;
    setG({
      ...g,
      offers: nextForSale ? g.offers : g.offers.filter((o) => !(o.playerId === p.id && o.intent === 'buy')),
      teams: g.teams.map((x) => (x.id === me.id ? { ...x, players: x.players.map((y) => (y.id === p.id ? { ...y, forSale: nextForSale, forLoan: nextForSale ? false : y.forLoan } : y)) } : x)),
    });
  };

  const toggleLoanList = (p: Player) => {
    if (p.loanStatus !== 'none' || p.retiring || p.sellLockSeason === g.season) return;
    const nextForLoan = !p.forLoan;
    setG({
      ...g,
      offers: nextForLoan ? g.offers : g.offers.filter((o) => !(o.playerId === p.id && o.intent === 'loan')),
      teams: g.teams.map((x) => (x.id === me.id ? { ...x, players: x.players.map((y) => (y.id === p.id ? { ...y, forLoan: nextForLoan, forSale: nextForLoan ? false : y.forSale } : y)) } : x)),
    });
  };

  const buyListedPlayer = (item: ClubListedPlayer) => {
    if (!tw.open || me.players.length >= 35 || me.budget < item.fee) return;
    const bought: Player = { ...item.player, id: `tr-${uid()}`, morale: 80, contract: 3, forSale: false, forLoan: false, loanStatus: 'none', buyOptionFee: undefined, sellLockSeason: g.season };
    const nextTeams = g.teams.map((tm) => {
      if (tm.id === me.id) return { ...tm, budget: +(tm.budget - item.fee).toFixed(1), players: [...tm.players, bought] };
      if (tm.id === item.clubId) return { ...tm, budget: +(tm.budget + item.fee).toFixed(1), players: tm.players.filter((pl) => pl.id !== item.player.id), xi: tm.xi.filter((id) => id !== item.player.id) };
      return tm;
    });
    const trustChange = bought.rating >= me.rating + 2 ? 2 : item.fee > me.budget * 0.65 ? -2 : 1;
    const sellerOut = g.teams.some((tm) => tm.id === item.clubId) ? {} : mapAnyTeam(g, item.clubId, (tm) => ({ ...tm, budget: +(tm.budget + item.fee).toFixed(1), players: tm.players.filter((pl) => pl.id !== item.player.id), xi: tm.xi.filter((id) => id !== item.player.id) }));
    setG({ ...g, ...sellerOut, trust: clamp(g.trust + trustChange, 0, 100), clubSaleList: g.clubSaleList.filter((x) => x.player.id !== item.player.id), teams: nextTeams, news: [tNews(lang, 'future_deal', { player: bought.name, club: item.clubName, amount: fmt(item.fee) }), ...g.news].slice(0, 60) });
  };

  const loanListedPlayer = (item: ClubListedPlayer) => {
    if (!tw.open || me.players.length >= 35 || me.budget < item.fee) return;
    const weeks = item.loanWeeks ?? 16;
    const joined: Player = { ...item.player, id: `lin-${uid()}`, loanStatus: 'loaned_in', loanClub: item.clubName, loanWeeks: weeks, loanFee: item.fee, buyOptionFee: item.buyOptionFee, forSale: false, forLoan: false, morale: 82, contract: 1, sellLockSeason: g.season };
    setG({
      ...g,
      clubLoanList: g.clubLoanList.filter((x) => x.player.id !== item.player.id),
      teams: g.teams.map((x) => (x.id === me.id ? { ...x, budget: +(x.budget - item.fee).toFixed(1), players: [...x.players, joined] } : x)),
      news: [tNews(lang, 'future_deal', { player: joined.name, club: item.clubName, amount: `${weeks}${wkU}` }), ...g.news].slice(0, 60),
    });
  };

  const exerciseBuyOption = (p: Player) => {
    if (!p.buyOptionFee || p.loanStatus !== 'loaned_in' || me.budget < p.buyOptionFee) return;
    const fee = p.buyOptionFee;
    setG({
      ...g,
      teams: g.teams.map((tm) =>
        tm.id === me.id
          ? { ...tm, budget: +(tm.budget - fee).toFixed(1), players: tm.players.map((pl) => (pl.id === p.id ? { ...pl, loanStatus: 'none', loanClub: undefined, loanWeeks: undefined, loanFee: undefined, buyOptionFee: undefined, contract: 3, morale: clamp(pl.morale + 10, 40, 100) } : pl)) }
          : tm
      ),
    });
  };

  const signFreeAgent = (p: Player) => {
    if (me.players.length >= 35) return;
    setG({
      ...g,
      freeAgents: g.freeAgents.filter((x) => x.id !== p.id),
      teams: g.teams.map((x) => (x.id === me.id ? { ...x, players: [...x.players, { ...p, morale: 82, contract: 2, forSale: false, forLoan: false, loanStatus: 'none', sellLockSeason: g.season }] } : x)),
      news: [tNews(lang, 'free_sign', { player: p.name }), ...g.news].slice(0, 60),
    });
  };

  const renewContract = (p: Player) => {
    if (p.loanStatus === 'loaned_in' || p.retiring || p.contract >= 4) return;
    const bonus = renewBonusOf(p);
    if (me.budget < bonus) return;
    const nextWage = Math.max(p.wage, wageOf(p.rating));
    const nextContract = Math.min(5, p.contract + 2);
    setG({
      ...g,
      teams: g.teams.map((x) => (x.id === me.id ? { ...x, budget: +(x.budget - bonus).toFixed(1), players: x.players.map((y) => (y.id === p.id ? { ...y, contract: nextContract, wage: nextWage, morale: clamp(y.morale + 8, 40, 100) } : y)) } : x)),
    });
  };

  const persuadeRetire = (p: Player) => {
    const cost = retireOfferCost(p);
    if (me.budget < cost) return;
    if (Math.random() < 0.5) {
      setG({ ...g, teams: g.teams.map((x) => (x.id === me.id ? { ...x, budget: +(x.budget - cost).toFixed(1), players: x.players.map((y) => (y.id === p.id ? { ...y, retiring: false, contract: Math.max(2, y.contract), morale: clamp(y.morale + 12, 40, 100) } : y)) } : x)) });
    } else {
      confirmRetire(p);
    }
  };

  const confirmRetire = (p: Player) => {
    setG({
      ...g, offers: g.offers.filter((o) => o.playerId !== p.id),
      teams: g.teams.map((x) => (x.id === me.id ? { ...x, players: x.players.filter((y) => y.id !== p.id), xi: x.xi.filter((id) => id !== p.id) } : x)),
    });
    if (detailId === p.id) setDetailId(null);
  };

  const setGRaw = setG;
  const attendCamp = () => {
    const grade = g.profile.lastGrade;
    if (!grade || g.season < 2 || g.profile.campSeason === g.season) return;
    const [p1, ph] = CAMP_ODDS[grade];
    const r = Math.random();
    const gain = r < p1 ? 1 : r < p1 + ph ? 0.5 : 0;
    const cur = computeManagerStars(g.profile);
    const nextStars = clamp(cur + gain, 0.5, 5);
    const line = lang === 'tr'
      ? `Antrenörlük kampı tamamlandı (sezon notu ${grade}): ${gain > 0 ? `+${gain} yıldız` : 'yıldız kazanılamadı'}`
      : `Coaching camp finished (season grade ${grade}): ${gain > 0 ? `+${gain} star` : 'no star gained'}`;
    const ng: Game = { ...g, profile: { ...g.profile, stars: nextStars, campSeason: g.season, campGain: gain }, news: [line, ...g.news].slice(0, 60) };
    setG(ng);
    if (activeSlot !== null) void saveToSlot(activeSlot, ng);
  };
  const acceptOffer = (offer: IncomingOffer) => {
    if (!tw.open) return;
    const p = me.players.find((x) => x.id === offer.playerId);
    if (!p) { setGRaw({ ...g, offers: g.offers.filter((o) => o.id !== offer.id) }); return; }
    const buyerId = offer.clubId || [...g.teams, ...(g.worldTeams || []), ...(g.euro?.rivals || []), ...(g.cup?.extraTeams || [])].find((x) => x.name === offer.club)?.id;
    const setG = (ng: Game) => {
      if (!buyerId) { setGRaw(ng); return; }
      setGRaw({
        ...ng,
        ...mapAnyTeam(ng, buyerId, (tm) => {
          const budget = Math.max(0.2, +(tm.budget - offer.amount).toFixed(1));
          if (offer.intent === 'loan') {
            const copy: Player = { ...p, id: `ln-${uid()}`, forSale: false, forLoan: false, loanStatus: 'loaned_in', loanClub: me.name, loanWeeks: 16, morale: clamp((p.morale || 70) + 4, 40, 100) };
            return { ...tm, budget, players: [...tm.players, copy] };
          }
          const bought: Player = { ...p, id: `tr-${uid()}`, forSale: false, forLoan: false, loanStatus: 'none', contract: rnd(2, 4), morale: clamp((p.morale || 70) + 6, 40, 100) };
          const nextPlayers = [...tm.players, bought];
          return { ...tm, budget, players: nextPlayers, xi: buildXI(nextPlayers, tm.formation, tm.xi) };
        }),
      });
    };
    if (offer.intent === 'loan') {
      setG({
        ...g, offers: g.offers.filter((o) => o.id !== offer.id),
        teams: g.teams.map((x) => (x.id === me.id ? { ...x, budget: +(x.budget + offer.amount).toFixed(1), xi: x.xi.filter((id) => id !== p.id), players: x.players.map((y) => (y.id === p.id ? { ...y, forLoan: false, loanStatus: 'loaned_out', loanClub: offer.club, loanWeeks: 16, loanWageShare: 0.75, buyOptionFee: offer.buyOptionFee } : y)) } : x)),
      });
      return;
    }
    const trustChange = offer.amount >= p.val ? 1 : -1;
    setG({ ...g, trust: clamp(g.trust + trustChange, 0, 100), offers: g.offers.filter((o) => o.id !== offer.id), teams: g.teams.map((x) => (x.id === me.id ? { ...x, budget: +(x.budget + offer.amount).toFixed(1), players: x.players.filter((y) => y.id !== p.id), xi: x.xi.filter((id) => id !== p.id) } : x)) });
  };

  const negotiateOffer = (offer: IncomingOffer) => {
    if (!tw.open) return;
    const ask = Math.max(offer.amount + 0.2, Math.round(offer.amount * 1.15 * 10) / 10);
    if (offer.finalWarning || offer.round >= 2) { setG({ ...g, offers: g.offers.filter((o) => o.id !== offer.id) }); return; }
    if (ask <= offer.maxAmount) {
      setG({ ...g, offers: g.offers.map((o) => (o.id === offer.id ? { ...o, amount: ask, round: o.round + 1 } : o)) });
    } else if (offer.maxAmount > offer.amount + 0.1 && Math.random() < 0.72) {
      setG({ ...g, offers: g.offers.map((o) => (o.id === offer.id ? { ...o, amount: offer.maxAmount, round: o.round + 1, finalWarning: true } : o)) });
    } else {
      setG({ ...g, offers: g.offers.filter((o) => o.id !== offer.id) });
    }
  };

  const rejectOffer = (offer: IncomingOffer) => setG({ ...g, offers: g.offers.filter((o) => o.id !== offer.id) });

  const scout = () => {
    if (me.budget < 2) return;
    const worldPool = [...(g.worldTeams || g.teams), ...(g.euro?.rivals || []), ...(g.cup?.extraTeams || [])];
    setG({
      ...g,
      clubSaleList: genClubSaleList(uniqTeamsByName(worldPool), me.id),
      clubLoanList: genClubLoanList(uniqTeamsByName(worldPool), me.id),
      freeAgents: [...g.freeAgents, ...genFreeAgents().slice(0, 6)].slice(0, 40),
      teams: g.teams.map((x) => (x.id === me.id ? { ...x, budget: +(x.budget - 2).toFixed(1) } : x)),
    });
  };

  const upgradeCost = g.academy.level * 5;
  const upgradeAcademy = () => {
    if (g.academy.level >= 5 || me.budget < upgradeCost) return;
    const nextLvl = g.academy.level + 1;
    setG({
      ...g,
      academy: { ...g.academy, level: nextLvl },
      teams: g.teams.map((x) => (x.id === me.id ? { ...x, budget: +(x.budget - upgradeCost).toFixed(1) } : x)),
    });
  };

  const scoutYouth = () => {
    const totalYouthCount = g.academy.youth.length + (g.academy.pendingAge20?.length || 0);
    if (totalYouthCount >= ACADEMY_CAPACITY || me.budget < 1.5) return;
    const youthStars = me.staff?.youth?.stars || 0;
    const addCount = Math.min(2, ACADEMY_CAPACITY - totalYouthCount);
    const found: Player[] = [];
    for (let i = 0; i < addCount; i++) found.push(mkYouth(g.academy.level, me.rating, youthStars, g.academy.youth.length + i));
    setG({
      ...g,
      academy: { ...g.academy, youth: [...g.academy.youth, ...found].slice(0, ACADEMY_CAPACITY) },
      teams: g.teams.map((x) => (x.id === me.id ? { ...x, budget: +(x.budget - 1.5).toFixed(1) } : x)),
    });
  };

  const trainYouth = (y: Player) => {
    if (g.academy.trainedWeek === g.week || (y.pot && y.rating >= y.pot) || me.budget < 0.5) return;
    const youthStars = me.staff?.youth?.stars || 0;
    const progGain = rnd(24, 42) + g.academy.level * 4 + youthStars * 3;
    const nextProg = (y.devProgress ?? 0) + progGain;
    const leveled = nextProg >= 100 && (!y.pot || y.rating < y.pot);
    const newRating = leveled ? Math.min(y.pot ?? 96, y.rating + 1) : y.rating;
    setG({
      ...g,
      academy: {
        ...g.academy, trainedWeek: g.week,
        youth: g.academy.youth.map((p) => (p.id === y.id ? { ...p, rating: newRating, devProgress: leveled ? +(nextProg - 100).toFixed(2) : +clamp(nextProg, 0, 99.9).toFixed(2), val: valueOf(newRating, p.age), wage: wageOf(newRating) } : p)),
      },
      teams: g.teams.map((x) => (x.id === me.id ? { ...x, budget: +(x.budget - 0.5).toFixed(1) } : x)),
    });
  };

  const promoteYouth = (y: Player) => {
    if (me.players.length >= 35) return;
    setG({
      ...g,
      academy: { ...g.academy, youth: g.academy.youth.filter((p) => p.id !== y.id) },
      teams: g.teams.map((x) => (x.id === me.id ? { ...x, players: [...x.players, { ...y, morale: 85, contract: 3, forSale: false, forLoan: false, loanStatus: 'none' }] } : x)),
    });
  };

  const releaseYouth = (y: Player) => setG({ ...g, academy: { ...g.academy, youth: g.academy.youth.filter((p) => p.id !== y.id) } });

  const resetScoutFilters = () => {
    setSearchQuery(''); setDebouncedSearch(''); setMpos('ALL'); setMinRatingFilter(0); setYouthOnlyFilter(false);
    setMinPotFilter(0); setAgeGroupFilter('ALL'); setFootFilter('ALL'); setSortBy('rating'); setAllVisibleLimit(50);
  };

  const activeOffers = g.offers.filter((o) => me.players.some((p) => p.id === o.playerId && !p.retiring && p.loanStatus === 'none'));
  const euroLeagueStandings = tab === 'avrupa' && g.euro ? euroLeagueTable(g.euro, [me, ...g.teams]) : [];
  const inRelZone = pos > table.length - league.rel;
  const lateSeason = g.week >= totalWeeks - 6;

  type UnifiedFixture = {
    key: string;
    week: number;
    order: number;
    compLabel: string;
    compColor: string;
    match: Match;
  };

  const unifiedFixtures: UnifiedFixture[] = (() => {
    if (tab !== 'fikstur') return [];
    const list: UnifiedFixture[] = [];
    const leagueLabel = trText(lang, 'fixLeagueTag');
    const cupLabelBase = tLeagueCupName(lang, league);

    if (g.euro) {
      const euShort = tCupShort(lang, g.euro.cup);
      const euColor = CUP_META[g.euro.cup].color;
      [...g.euro.leagueMatches, ...g.euro.knockout]
        .filter((m) => m.home === me.id || m.away === me.id)
        .forEach((m, idx) => {
          const stageTxt = m.stage === 'Lig' ? `MD ${(m.round ?? 0) + 1}` : `${m.stage}${m.leg ? ` (${m.leg})` : ''}`;
          list.push({ key: `eu-${m.week}-${idx}`, week: m.week, order: 0, compLabel: `${euShort} • ${stageTxt}`, compColor: euColor, match: m });
        });
    }

    if (g.cup) {
      g.cup.matches
        .filter((m) => m.home === me.id || m.away === me.id)
        .forEach((m, idx) => {
          const stageTxt = `${m.stage || ''}${m.leg ? ` (${m.leg})` : ''}`;
          list.push({ key: `cup-${m.week}-${idx}`, week: m.week, order: 1, compLabel: `${cupLabelBase} • ${stageTxt}`, compColor: DOM_COLOR, match: m });
        });
    }

    g.matches
      .filter((m) => m.home === me.id || m.away === me.id)
      .forEach((m, idx) => {
        list.push({ key: `lg-${m.week}-${idx}`, week: m.week, order: 2, compLabel: `${leagueLabel} • ${trText(lang, 'fixWeekShort')}${m.week + 1}`, compColor: C.accent, match: m });
      });

    return list.sort((a, b) => a.week - b.week || a.order - b.order);
  })();

  const squadAlertCount = retiringPlayers.length + (lateSeason ? expiringPlayers.length : 0);
  const academyAlertCount = pendingAge20List.length;

  const tabs: [Tab, string][] = [
    ['ana', trText(lang, 'tabHome')],
    ['lig', trText(lang, 'tabLeague')],
    ['avrupa', trText(lang, 'tabEuro')],
    ['ulusal', trText(lang, 'tabCup')],
    ['dizilis', trText(lang, 'tabPlan')],
    ['fikstur', trText(lang, 'tabFixture')],
    ['kadro', squadAlertCount ? `${trText(lang, 'tabSquad')} (${squadAlertCount})` : trText(lang, 'tabSquad')],
    ['yonetim', trText(lang, 'tabBoard')],
    ['ekip', trText(lang, 'tabStaff')],
    ['altyapi', academyAlertCount ? `${trText(lang, 'tabAcademy')} (${academyAlertCount})` : trText(lang, 'tabAcademy')],
    ['transfer', activeOffers.length ? `${trText(lang, 'tabTransfer')} (${activeOffers.length})` : trText(lang, 'tabTransfer')],
    ['veribankasi', trText(lang, 'tabDataBank')],
    ['kariyer', g.jobOffers.length ? `${trText(lang, 'tabCareer')} (${g.jobOffers.length})` : trText(lang, 'tabCareer')],
    ['haber', trText(lang, 'tabNews')],
  ];

  const winRate = g.profile.played ? Math.round((g.profile.w / g.profile.played) * 100) : 0;

  return (
    <SafeAreaView style={s.root}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={Platform.OS === 'ios' ? 12 : 0}>
        <NewspaperModal issue={newspaper} lang={lang} onClose={handleCloseNewspaper} />
        {/* OYUNCU DETAY MODALI */}
        <Modal visible={!!detailPlayer} transparent animationType="fade" onRequestClose={() => setDetailId(null)}>
          <View style={s.modalBg}>
            <Pressable style={StyleSheet.absoluteFill} onPress={() => setDetailId(null)} />
            {detailPlayer && detailNat && (
              <View style={[s.modalCard, { maxHeight: '88%' }]}>
                <ScrollView keyboardShouldPersistTaps="handled">
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <View style={{ flex: 1 }}>
                      <Text style={[s.dim, { color: C.accent, fontWeight: '800' }]}>
                        {tPos(lang, detailPlayer.pos)} • {tPosName(lang, detailPlayer.pos)}
                        {detailPlayer.pos2 ? ` | ${tPos(lang, detailPlayer.pos2)} (${tPosName(lang, detailPlayer.pos2)})` : ''}
                      </Text>
                      <Text style={[s.title, { fontSize: 20, marginTop: 2 }]}>{detailPlayer.name}</Text>
                      <Text style={s.dim}>
                        {detailPlayer.age}y {detailPlayer.pot && detailPlayer.age <= 24 ? `• ${trText(lang, 'acadPotLabel')} ${detailPlayer.pot}` : ''}
                        {detailPlayer.inj > 0 ? ` • ${trText(lang, 'statInj')} ${detailPlayer.inj}${wkU}` : ''}
                        {detailPlayer.susp > 0 ? ` • ${trText(lang, 'statBan')} ${detailPlayer.susp}` : ''}
                      </Text>
                      <Text style={[s.dim, { marginTop: 4 }]}>
                        {detailPlayer.height || 180}cm • {detailPlayer.weight || 75}kg • {tFoot(lang, detailPlayer.foot)} • {(detailNat.flag || '')} {tCountryName(lang, detailNat.countryKey)}
                      </Text>
                      <ArchetypeBadge player={detailPlayer} lang={lang} />
                    </View>
                    <View style={s.ratingBadge}>
                      <Text style={s.ratingBadgeVal}>{detailPlayer.rating}</Text>
                      <Text style={s.ratingBadgeLbl}>{trText(lang, 'statEff')} {Math.round(eff(detailPlayer))}</Text>
                    </View>
                  </View>

                  <View style={[s.statGrid, { marginTop: 12 }]}>
                    <View style={s.statBox}><Text style={s.statVal}>{detailPlayer.apps}</Text><Text style={s.dim}>{trText(lang, 'statApps')}</Text></View>
                    <View style={s.statBox}><Text style={[s.statVal, { color: C.accent }]}>{detailPlayer.goals}</Text><Text style={s.dim}>{trText(lang, 'statGoals')}</Text></View>
                    <View style={s.statBox}><Text style={[s.statVal, { color: C.good }]}>{detailPlayer.assists}</Text><Text style={s.dim}>{trText(lang, 'statAssists')}</Text></View>
                    <View style={s.statBox}><Text style={[s.statVal, { color: C.sec }]}>%{Math.round(detailPlayer.devProgress ?? 0)}</Text><Text style={s.dim}>{trText(lang, 'acadDevLabel')}</Text></View>
                  </View>

                  <View style={[s.card, { marginHorizontal: 0, marginTop: 12, backgroundColor: C.bg }]}>
                    <Text style={s.dim}>
                      +{weeklyDevGain(detailPlayer, detailPlayer.loanStatus === 'loaned_out', me.staff, me.trainingFocus, trainingFacLvl).toFixed(1)}/{wkU} • Form {detailPlayer.form.toFixed(1)}
                    </Text>
                    <Text style={[s.dim, { marginTop: 4 }]}>
                      {fmt(detailPlayer.val)} • {fmtWage(effectiveWage(detailPlayer), lang)}/{wkU} • {detailPlayer.contract}Y
                    </Text>
                    {(detailPlayer.intlApps || 0) > 0 && (
                      <Text style={[s.dim, { marginTop: 4, color: C.good }]}>
                        {(detailNat.flag || '')} {tCountryName(lang, detailNat.countryKey)} • {detailPlayer.intlApps}M • {detailPlayer.intlMins || 0}' • {detailPlayer.intlGoals || 0}G • {detailPlayer.intlAssists || 0}A
                      </Text>
                    )}
                  </View>

                  {detailPlayer.loanStatus === 'loaned_in' && detailPlayer.buyOptionFee ? (
                    <Btn label={`${trText(lang, 'sqBuyOption')} (${fmt(detailPlayer.buyOptionFee)})`} color={C.good} disabled={me.budget < detailPlayer.buyOptionFee} onPress={() => exerciseBuyOption(detailPlayer)} />
                  ) : null}

                  {detailPlayer.age < 20 && detailPlayer.loanStatus === 'none' && !detailPlayer.retiring && (
                    <Btn ghost label={trText(lang, 'sqSendAcademy')} onPress={() => sendSquadPlayerToAcademy(detailPlayer)} />
                  )}

                  {detailPlayer.retiring ? (
                    <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
                      <Pressable onPress={() => persuadeRetire(detailPlayer)} style={[s.mini, { flex: 1.5, alignItems: 'center', paddingVertical: 10, backgroundColor: C.good }]}>
                        <Text style={s.miniText}>{trText(lang, 'sqPersuade')} ({fmt(retireOfferCost(detailPlayer))})</Text>
                      </Pressable>
                      <Pressable onPress={() => confirmRetire(detailPlayer)} style={[s.miniGhost, { flex: 1, alignItems: 'center', paddingVertical: 10, borderColor: C.warn }]}>
                        <Text style={{ color: C.warn, fontWeight: '700', fontSize: 13 }}>{trText(lang, 'sqRetire')}</Text>
                      </Pressable>
                    </View>
                  ) : (
                    <>
                      <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
                        {detailPlayer.loanStatus === 'none' && detailPlayer.sellLockSeason !== g.season && (
                          <>
                            <Pressable onPress={() => toggleSaleList(detailPlayer)} style={[s.mini, { flex: 1, alignItems: 'center', paddingVertical: 10, backgroundColor: detailPlayer.forSale ? C.warn : C.accent }]}>
                              <Text style={s.miniText}>{detailPlayer.forSale ? trText(lang, 'sqOnSale') : trText(lang, 'sqPutSale')}</Text>
                            </Pressable>
                            <Pressable onPress={() => toggleLoanList(detailPlayer)} style={[s.mini, { flex: 1, alignItems: 'center', paddingVertical: 10, backgroundColor: detailPlayer.forLoan ? C.warn : C.sec }]}>
                              <Text style={s.miniText}>{detailPlayer.forLoan ? trText(lang, 'sqOnLoan') : trText(lang, 'sqPutLoan')}</Text>
                            </Pressable>
                          </>
                        )}
                        {detailPlayer.loanStatus !== 'loaned_in' && detailPlayer.contract < 4 && (
                          <Pressable onPress={() => renewContract(detailPlayer)} style={[s.mini, { flex: 1, alignItems: 'center', paddingVertical: 10, backgroundColor: C.good }]}>
                            <Text style={s.miniText}>{trText(lang, 'sqRenew')}</Text>
                          </Pressable>
                        )}
                      </View>
                      {detailPlayer.loanStatus === 'none' && (
                        <Pressable onPress={() => releasePlayerToFree(detailPlayer)} style={[s.miniGhost, { alignItems: 'center', paddingVertical: 9, marginTop: 8, borderColor: C.warn }]}>
                          <Text style={{ color: C.warn, fontWeight: '700', fontSize: 13 }}>{trText(lang, 'acadAge20Release')}</Text>
                        </Pressable>
                      )}
                    </>
                  )}
                  <Btn ghost label="X" onPress={() => setDetailId(null)} />
                </ScrollView>
              </View>
            )}
          </View>
        </Modal>

        {/* OYUN PLANI OYUNCU DETAY MODALI (KONDİSYON, FORM, MORAL, SAKATLIK/CEZA) */}
        <Modal visible={!!planDetailId} transparent animationType="fade" onRequestClose={() => setPlanDetailId(null)}>
          <View style={s.modalBg}>
            <Pressable style={StyleSheet.absoluteFill} onPress={() => setPlanDetailId(null)} />
            {(() => {
              const pp = planDetailId ? me.players.find((x) => x.id === planDetailId) : null;
              if (!pp) return null;
              const isTr = lang === 'tr';
              const slot = assignedById.get(pp.id);
              const inXI = !!slot;
              const condPct = pp.inj > 0 ? clamp(45 - pp.inj * 5, 15, 45) : clamp(Math.round(78 + (pp.form - 5) * 3.5 + (pp.morale - 70) * 0.25), 55, 100);
              const condColor = condPct >= 80 ? C.good : condPct >= 60 ? C.sec : C.warn;
              return (
                <View style={[s.modalCard, { maxHeight: '85%' }]}>
                  <ScrollView>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <View style={{ flex: 1, paddingRight: 8 }}>
                        <Text style={[s.dim, { color: C.accent, fontWeight: '800' }]}>
                          {tPos(lang, pp.pos)} • {tPosName(lang, pp.pos)}{pp.pos2 ? ` | ${tPos(lang, pp.pos2)}` : ''}
                        </Text>
                        <Text style={[s.title, { fontSize: 19, marginTop: 2 }]}>{pp.name}</Text>
                        <Text style={s.dim}>{pp.age}{isTr ? ' yaş' : 'y'} • {tFoot(lang, pp.foot)}</Text>
                      </View>
                      <View style={s.ratingBadge}>
                        <Text style={s.ratingBadgeVal}>{pp.rating}</Text>
                        <Text style={s.ratingBadgeLbl}>{trText(lang, 'statEff')} {Math.round(eff(pp))}</Text>
                      </View>
                    </View>

                    <View style={[s.statGrid, { marginTop: 12 }]}>
                      <View style={s.statBox}>
                        <Text style={[s.statVal, { color: condColor }]}>%{condPct}</Text>
                        <Text style={s.dim}>{isTr ? 'Kondisyon' : 'Fitness'}</Text>
                      </View>
                      <View style={s.statBox}>
                        <Text style={[s.statVal, { color: pp.form >= 6.5 ? C.good : pp.form <= 4 ? C.warn : C.accent }]}>{pp.form.toFixed(1)}</Text>
                        <Text style={s.dim}>{isTr ? 'Form' : 'Form'}</Text>
                      </View>
                      <View style={s.statBox}>
                        <Text style={[s.statVal, { color: pp.morale >= 75 ? C.good : pp.morale < 55 ? C.warn : C.text }]}>%{Math.round(pp.morale)}</Text>
                        <Text style={s.dim}>{isTr ? 'Moral' : 'Morale'}</Text>
                      </View>
                    </View>

                    {pp.inj > 0 && (
                      <View style={[s.card, { marginHorizontal: 0, marginTop: 12, backgroundColor: C.bg, borderColor: C.warn }]}>
                        <Text style={{ color: C.warn, fontWeight: '800', fontSize: 14 }}>
                          🩹 {isTr ? 'SAKAT' : 'INJURED'} ({pp.inj} {isTr ? 'hafta' : 'weeks'})
                        </Text>
                        <Text style={[s.text, { marginTop: 4, fontSize: 13 }]}>
                          {isTr ? 'Sakatlık Nedeni' : 'Injury Reason'}: <Text style={{ fontWeight: '800' }}>{pp.injReason || (isTr ? 'Antrenman / Maç Sakatlığı' : 'Match / Training Injury')}</Text>
                        </Text>
                      </View>
                    )}

                    {pp.susp > 0 && (
                      <View style={[s.card, { marginHorizontal: 0, marginTop: 10, backgroundColor: C.bg, borderColor: C.red }]}>
                        <Text style={{ color: C.red, fontWeight: '800', fontSize: 14 }}>
                          🟥 {isTr ? 'CEZALI' : 'SUSPENDED'} ({pp.susp} {isTr ? 'maç' : 'match(es)'})
                        </Text>
                        <Text style={[s.text, { marginTop: 4, fontSize: 13 }]}>
                          {isTr ? 'Ceza Nedeni' : 'Suspension Reason'}: <Text style={{ fontWeight: '800' }}>{pp.suspReason || (isTr ? 'Kart Cezası' : 'Card Suspension')}</Text>
                        </Text>
                      </View>
                    )}

                    {pp.inj === 0 && pp.susp === 0 && pp.loanStatus !== 'loaned_out' && (
                      <Btn
                        color={inXI ? C.warn : C.good}
                        label={inXI ? (isTr ? "İlk 11'den Çıkar" : 'Remove from XI') : (isTr ? "İlk 11'e Al" : 'Add to XI')}
                        onPress={() => {
                          if (inXI) {
                            toggle(pp);
                          } else {
                            const curXiPlayers = lineup(me);
                            if (curXiPlayers.length < 11) {
                              toggle(pp);
                            } else {
                              const samePos = curXiPlayers.filter((x) => x.pos === pp.pos).sort((a, b) => eff(a) - eff(b));
                              const fallbackPool = pp.pos === 'KL'
                                ? curXiPlayers.filter((x) => x.pos === 'KL')
                                : curXiPlayers.filter((x) => x.pos !== 'KL');
                              const toReplace = samePos[0] || [...fallbackPool].sort((a, b) => eff(a) - eff(b))[0] || curXiPlayers[0];
                              if (toReplace) {
                                const nextXi = curXiPlayers.filter((x) => x.id !== toReplace.id).map((x) => x.id);
                                nextXi.push(pp.id);
                                updateMe({ xi: nextXi });
                                setHint('');
                              }
                            }
                          }
                          setPlanDetailId(null);
                        }}
                      />
                    )}
                    <Btn ghost label={isTr ? 'Kapat' : 'Close'} onPress={() => setPlanDetailId(null)} />
                  </ScrollView>
                </View>
              );
            })()}
          </View>
        </Modal>

        {/* ANTRENÖR DETAY & İŞE AL MODALI */}
        <Modal visible={!!coachModal} transparent animationType="fade" onRequestClose={() => setCoachModal(null)}>
          <View style={s.modalBg}>
            <Pressable style={StyleSheet.absoluteFill} onPress={() => setCoachModal(null)} />
            {coachModal && (() => {
              const isTr = lang === 'tr';
              const curInRole = me.staff?.[coachModal.role];
              const canAfford = me.budget >= coachModal.fee;
              return (
                <View style={[s.modalCard, { maxHeight: '85%' }]}>
                  <Text style={[s.dim, { color: C.accent, fontWeight: '800' }]}>{tCoachRole(lang, coachModal.role).toUpperCase()}</Text>
                  <Text style={[s.title, { fontSize: 20, marginTop: 4 }]}>{coachModal.name}</Text>
                  <Text style={{ color: C.accent, fontSize: 16, fontWeight: '800', marginTop: 4 }}>{starStr(coachModal.stars)} ({coachModal.stars}/5)</Text>
                  <Text style={[s.dim, { marginTop: 4 }]}>{coachModal.age} {isTr ? 'yaş' : 'y/o'}</Text>

                  <View style={[s.card, { marginHorizontal: 0, marginTop: 12, backgroundColor: C.bg }]}>
                    <Text style={[s.text, { fontSize: 13 }]}>{tCoachBonus(lang, coachModal.role)}</Text>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 }}>
                      <Text style={s.dim}>{isTr ? 'İmza / Tazminat Ücreti' : 'Signing Fee'}</Text>
                      <Text style={[s.text, { fontWeight: '800' }]}>{fmt(coachModal.fee)}</Text>
                    </View>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
                      <Text style={s.dim}>{isTr ? 'Haftalık Maaş' : 'Weekly Wage'}</Text>
                      <Text style={[s.text, { fontWeight: '700' }]}>{fmtWage(coachModal.wage, lang)}/{wkU}</Text>
                    </View>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
                      <Text style={s.dim}>{isTr ? 'Mevcut Antrenör' : 'Current Coach'}</Text>
                      <Text style={s.dim}>{curInRole ? `${curInRole.name} (${curInRole.stars}★)` : (isTr ? 'Yok' : 'None')}</Text>
                    </View>
                  </View>

                  {!canAfford && (
                    <Text style={{ color: C.warn, fontWeight: '700', fontSize: 12, marginTop: 8 }}>
                      ⚠️ {isTr ? 'Kulüp bütçesi yetersiz.' : 'Insufficient club budget.'}
                    </Text>
                  )}

                  <Btn
                    color={C.good}
                    disabled={!canAfford}
                    label={`${isTr ? 'İşe Al' : 'Hire'} (${fmt(coachModal.fee)})`}
                    onPress={() => { hireCoach(coachModal); setCoachModal(null); }}
                  />
                  <Btn ghost label={trText(lang, 'cancelBtn')} onPress={() => setCoachModal(null)} />
                </View>
              );
            })()}
          </View>
        </Modal>

        {/* TAKIM KADROSU İNCELEME MODALI */}
        <Modal visible={!!inspectedTeam} transparent animationType="fade" onRequestClose={() => setInspectTeamId(null)}>
          <View style={s.modalBg}>
            <Pressable style={StyleSheet.absoluteFill} onPress={() => setInspectTeamId(null)} />
            {inspectedTeam && (
              <View style={[s.modalCard, { maxHeight: '86%' }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                  <TeamShield teamName={inspectedTeam.name} size={42} leagueId={league.id} />
                  <View style={{ flex: 1 }}>
                    <Text style={[s.title, { fontSize: 18 }]} numberOfLines={1}>{inspectedTeam.name}</Text>
                    <Text style={s.dim}>OVR {teamPower(inspectedTeam).toFixed(1)} • {inspectedTeam.formation} • {tStyle(lang, inspectedTeam.style)}</Text>
                  </View>
                </View>
                <ScrollView style={{ maxHeight: 430 }}>
                  {POS.flatMap((ps) => {
                    const list = inspectedTeam.players.filter((p) => p.pos === ps).sort((a, b) => b.rating - a.rating);
                    if (!list.length) return [];
                    return [
                      <View key={`hdr-${ps}`} style={{ paddingTop: 6, paddingBottom: 2 }}>
                        <Text style={[s.dim, { fontSize: 11, fontWeight: '800', color: C.accent }]}>
                          {tPosName(lang, ps).toUpperCase()} ({tPos(lang, ps)})
                        </Text>
                      </View>,
                      ...list.map((p) => {
                        const alreadyAgreed = g.futureTransfers.some((ft) => ft.player.id === p.id);
                        const isOtherTeam = inspectedTeam.id !== me.id;
                        const pNat = resolvePlayerNation(p, league.country);
                        return (
                          <Pressable
                            key={p.id}
                            disabled={!isOtherTeam || alreadyAgreed}
                            onPress={() => { const tTeam = inspectedTeam; setInspectTeamId(null); openFutureOfferModal(tTeam, p); }}
                            style={[s.row, isOtherTeam && { borderBottomWidth: 1, borderBottomColor: C.line }, alreadyAgreed && { opacity: 0.55 }]}
                          >
                            <Text style={[s.cellN, { color: C.accent, width: 52, fontSize: 12, fontWeight: '700' }]}>
                              {tPos(lang, p.pos)}{p.pos2 ? `/${tPos(lang, p.pos2)}` : ''}
                            </Text>
                            <View style={{ flex: 1, marginRight: 6 }}>
                              <Text style={[s.text, { fontSize: 14 }]} numberOfLines={1}>{p.name}</Text>
                              <Text style={[s.dim, { fontSize: 11 }]}>{p.age}y • {tFoot(lang, p.foot)} • {(pNat.flag || '')} {tCountryName(lang, pNat.countryKey)} • {fmt(p.val)}</Text>
                            </View>
                            <Text style={[s.text, { fontWeight: '800' }]}>{p.rating}</Text>
                          </Pressable>
                        );
                      }),
                    ];
                  })}
                </ScrollView>
                <Btn ghost label="X" onPress={() => setInspectTeamId(null)} />
              </View>
            )}
          </View>
        </Modal>

        {/* SÖZLEŞME YENİLEME TEKLİFİ */}
        <Modal visible={!!renewal} transparent animationType="fade" onRequestClose={() => {}}>
          <View style={s.modalBg}>
            {renewal && (
              <View style={s.modalCard}>
                <Text style={{ color: C.accent, fontWeight: '800', fontSize: 12 }}>{lang === 'tr' ? 'YÖNETİM KURULU' : 'THE BOARD'}</Text>
                <Text style={[s.title, { fontSize: 18, marginTop: 4 }]}>📝 {lang === 'tr' ? 'Sözleşme Yenileme Teklifi' : 'Contract Extension Offer'}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 }}>
                  <TeamShield teamName={me.name} size={44} leagueId={league.id} />
                  <View style={{ flex: 1 }}>
                    <Text style={s.title}>{me.name}</Text>
                    <Text style={s.dim}>S{g.season} • #{renewal.pos} • {lang === 'tr' ? 'Güven' : 'Trust'} %{renewal.trust}</Text>
                  </View>
                  <View style={{ alignItems: 'center' }}>
                    <Text style={{ color: C.accent, fontSize: 26, fontWeight: '900' }}>{renewal.grade}</Text>
                    <Text style={[s.dim, { fontSize: 10 }]}>{lang === 'tr' ? 'Sezon notu' : 'Grade'}</Text>
                  </View>
                </View>
                <Text style={[s.text, { marginTop: 10 }]}>
                  {renewal.grade === 'A'
                    ? (lang === 'tr' ? 'Harika bir sezon geçirdin. Yönetim seninle uzun vadeli devam etmek istiyor.' : 'A fantastic season. The board wants to continue with you long-term.')
                    : renewal.grade === 'B'
                      ? (lang === 'tr' ? 'İyi bir sezondu. Yönetim sözleşmeni yenilemek istiyor.' : 'A good season. The board wants to extend your contract.')
                      : (lang === 'tr' ? 'Hedefleri karşıladın. Yönetim seninle bir sezon daha devam etmeyi teklif ediyor.' : 'You met the targets. The board offers you one more season.')}
                </Text>
                <Text style={[s.dim, { marginTop: 4 }]}>{renewal.summary}</Text>
                {renewal.promoted ? <Text style={{ color: C.good, fontWeight: '800', marginTop: 6 }}>{lang === 'tr' ? '🎉 Takımın bir üst lige yükseliyor!' : '🎉 Your club is promoted to the top division!'}</Text> : null}
                <Btn color={C.good} label={lang === 'tr' ? `Devam: ${me.name} ile yeni sezon` : `Stay: new season with ${me.name}`} onPress={() => { setRenewal(null); newSeason({ renewed: true }); }} />
                <Btn ghost label={lang === 'tr' ? 'Takımdan ayrıl (diğer teklifleri gör)' : 'Leave the club (see other offers)'} onPress={leaveClub} />
              </View>
            )}
          </View>
        </Modal>

        {/* RAKİP ANALİZİ MODALI */}
        <Modal visible={!!analysisTeam} transparent animationType="fade" onRequestClose={() => setAnalysisTeamId(null)}>
          <View style={s.modalBg}>
            <Pressable style={StyleSheet.absoluteFill} onPress={() => setAnalysisTeamId(null)} />
            {analysisTeam && (
              <View style={[s.modalCard, { maxHeight: '88%' }]}>
                <ScrollView>
                  <Text style={[s.dim, { color: C.accent, fontWeight: '800' }]}>{trText(lang, 'oppAnalysis').toUpperCase()}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4, marginBottom: 10 }}>
                    <TeamShield teamName={analysisTeam.name} size={42} leagueId={league.id} />
                    <View style={{ flex: 1 }}>
                      <Text style={[s.title, { fontSize: 18 }]} numberOfLines={1}>{analysisTeam.name}</Text>
                      <Text style={s.dim}>OVR {teamPower(analysisTeam).toFixed(1)} • {formOf(analysisTeam.id) || '-'}</Text>
                    </View>
                  </View>
                  <View style={[s.card, { marginHorizontal: 0, marginBottom: 10, backgroundColor: C.bg }]}>
                    <Text style={[s.text, { fontWeight: '700' }]}>{analysisTeam.formation} • {tStyle(lang, analysisTeam.style)}</Text>
                    <Text style={[s.dim, { marginTop: 2 }]}>{tStyleDesc(lang, analysisTeam.style)}</Text>
                  </View>
                  <Pitch team={analysisTeam} lang={lang} />
                  <Btn ghost label="X" onPress={() => setAnalysisTeamId(null)} />
                </ScrollView>
              </View>
            )}
          </View>
        </Modal>

        {/* OYUNCU PROFİLİ & TRANSFER TEKLİFİ */}
        <Modal visible={!!offerModal} transparent animationType="fade" onRequestClose={() => setOfferModal(null)}>
          <View style={s.modalBg}>
            <Pressable style={StyleSheet.absoluteFill} onPress={() => setOfferModal(null)} />
            {offerModal && (() => {
              const pl = offerModal.player;
              const Lx = (a: string, b: string) => (lang === 'tr' ? a : b);
              const nat = resolvePlayerNation(pl, league.country);
              const sellerTeam = findAnyTeam(offerModal.teamId);
              const sellerStarter = !!sellerTeam && sellerTeam.xi.includes(pl.id);
              const ask = Math.max(0.5, Math.round(pl.val * 1.05 * 10) / 10);
              const clubChance = offerAmount >= ask ? 1 : offerAmount >= pl.val * 0.9 ? 0.65 : 0;
              const playerChance = clamp(0.68 + (g.profile.rep - 50) * 0.004 + clamp((offerAmount - ask) * 0.08, -0.15, 0.25), 0.35, 0.95);
              const total = clubChance * playerChance;
              const totalColor = total >= 0.6 ? C.good : total >= 0.3 ? '#F59E0B' : C.warn;
              const myXiSame = me.xi.map((id) => me.players.find((x) => x.id === id)).filter((x): x is Player => !!x && x.pos === pl.pos).sort((x, y) => y.rating - x.rating);
              const weakest = myXiSame[myXiSame.length - 1];
              const bestSame = [...me.players].filter((x) => x.pos === pl.pos).sort((x, y) => y.rating - x.rating)[0];
              const diff = weakest ? pl.rating - weakest.rating : 0;
              const verdict = !weakest
                ? { txt: Lx('Mevcut diziliş bu mevkiyi kullanmıyor', 'Your formation does not use this position'), color: C.dim }
                : diff > 0
                  ? { txt: Lx(`İlk 11'e girer (+${diff} fark)`, `Would start (+${diff})`), color: C.good }
                  : diff >= -2
                    ? { txt: Lx('Rotasyon seçeneği olur', 'A rotation option'), color: '#F59E0B' }
                    : { txt: Lx('Yedek kalır', 'Would be a backup'), color: C.warn };
              const squadCount = me.players.length + g.futureTransfers.length;
              const step = offerAmount < 10 ? 0.5 : offerAmount < 50 ? 1 : 5;
              const wageNow = effectiveWage(pl);
              const goalsAll = pl.goals + pl.euGoals + pl.cupGoals;
              const assistsAll = pl.assists + pl.euAssists + pl.cupAssists;
              const appsAll = pl.apps + pl.euApps + pl.cupApps;
              const bar = (v: number, col: string) => (
                <View style={{ height: 6, borderRadius: 3, backgroundColor: C.line, overflow: 'hidden', marginTop: 4 }}>
                  <View style={{ width: `${Math.round(clamp(v, 0, 1) * 100)}%`, height: 6, backgroundColor: col }} />
                </View>
              );
              const box = (label: string, val: string, color?: string) => (
                <View style={s.statBox}><Text style={[s.statVal, color ? { color } : null]}>{val}</Text><Text style={s.dim}>{label}</Text></View>
              );
              return (
                <View style={[s.modalCard, { maxHeight: '92%' }]}>
                  <ScrollView style={{ flexShrink: 1 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={true}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                      <TeamShield teamName={offerModal.teamName} size={34} leagueId={league.id} />
                      <View style={{ flex: 1 }}>
                        <Text style={[s.dim, { fontWeight: '700' }]} numberOfLines={1}>{offerModal.teamName}</Text>
                        <Text style={[s.dim, { fontSize: 11 }]}>
                          {sellerTeam ? (sellerStarter ? Lx('İlk 11 oyuncusu', 'First-team starter') : Lx('Yedek / rotasyon oyuncusu', 'Squad / rotation player')) : Lx('Serbest oyuncu', 'Free agent')}
                        </Text>
                      </View>
                    </View>

                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <View style={{ flex: 1, paddingRight: 8 }}>
                        <Text style={[s.dim, { color: C.accent, fontWeight: '800' }]}>
                          {tPos(lang, pl.pos)} • {tPosName(lang, pl.pos)}{pl.pos2 ? ` | ${tPos(lang, pl.pos2)}` : ''}
                        </Text>
                        <Text style={[s.title, { fontSize: 21, marginTop: 2 }]}>{pl.name}</Text>
                        <Text style={s.dim}>{pl.age}{Lx(' yaş', 'y')} • {(nat.flag || '')} {tCountryName(lang, nat.countryKey)}</Text>
                        <Text style={[s.dim, { marginTop: 2 }]}>{pl.height || 180}cm • {pl.weight || 75}kg • {tFoot(lang, pl.foot)}</Text>
                        <ArchetypeBadge player={pl} lang={lang} />
                      </View>
                      <View style={s.ratingBadge}>
                        <Text style={s.ratingBadgeVal}>{pl.rating}</Text>
                        <Text style={s.ratingBadgeLbl}>{pl.pot && pl.pot > pl.rating ? `${Lx('Pot.', 'Pot.')} ${pl.pot}` : Lx('Güç', 'OVR')}</Text>
                      </View>
                    </View>

                    <View style={[s.statGrid, { marginTop: 10 }]}>
                      {box(Lx('Maç', 'Apps'), String(appsAll))}
                      {box(Lx('Gol', 'Goals'), String(goalsAll), C.accent)}
                      {box(Lx('Asist', 'Assists'), String(assistsAll), C.good)}
                      {box('Form', pl.form.toFixed(1), pl.form >= 6.5 ? C.good : pl.form <= 4 ? C.warn : undefined)}
                    </View>
                    {(pl.inj > 0 || pl.susp > 0 || pl.retiring) ? (
                      <Text style={{ color: C.warn, fontWeight: '700', fontSize: 12, marginTop: 6 }}>
                        {pl.inj > 0 ? `🩹 ${Lx('Sakat', 'Injured')} ${pl.inj}${wkU}  ` : ''}{pl.susp > 0 ? `⛔ ${Lx('Cezalı', 'Banned')} ${pl.susp}  ` : ''}{pl.retiring ? `🏁 ${Lx('Emeklilik yolunda', 'Retiring')}` : ''}
                      </Text>
                    ) : null}

                    <View style={[s.card, { marginHorizontal: 0, marginTop: 10, backgroundColor: C.bg }]}>
                      <Text style={[s.dim, { fontWeight: '800', color: C.accent }]}>{Lx('SÖZLEŞME & DEĞER', 'CONTRACT & VALUE')}</Text>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
                        <Text style={s.dim}>{Lx('Piyasa değeri', 'Market value')}</Text><Text style={s.text}>{fmt(pl.val)}</Text>
                      </View>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 3 }}>
                        <Text style={s.dim}>{Lx('Kulübün istediği', 'Asking price')}</Text><Text style={[s.text, { fontWeight: '800' }]}>{fmt(ask)}</Text>
                      </View>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 3 }}>
                        <Text style={s.dim}>{Lx('Haftalık maaş', 'Weekly wage')}</Text><Text style={s.text}>{fmtWage(wageNow, lang)}/{wkU}</Text>
                      </View>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 3 }}>
                        <Text style={s.dim}>{Lx('Sözleşme', 'Contract')}</Text><Text style={s.text}>{pl.contract} {Lx('yıl', 'yrs')}</Text>
                      </View>
                    </View>

                    <View style={[s.card, { marginHorizontal: 0, marginTop: 8, backgroundColor: C.bg }]}>
                      <Text style={[s.dim, { fontWeight: '800', color: C.accent }]}>{Lx('TAKIMINA ETKİSİ', 'IMPACT ON YOUR SQUAD')}</Text>
                      <Text style={{ color: verdict.color, fontWeight: '800', marginTop: 6 }}>{verdict.txt}</Text>
                      {bestSame ? (
                        <Text style={[s.dim, { marginTop: 3 }]}>
                          {Lx('Mevkideki en iyi oyuncun', 'Your best at this position')}: {bestSame.name} ({bestSame.rating})
                        </Text>
                      ) : (
                        <Text style={[s.dim, { marginTop: 3 }]}>{Lx('Kadronda bu mevkide oyuncu yok', 'You have no player at this position')}</Text>
                      )}
                      <Text style={[s.dim, { marginTop: 3 }]}>
                        {Lx('Kadro', 'Squad')} {squadCount}/35 → {squadCount + 1}/35 • {Lx('Bütçe', 'Budget')} {fmt(me.budget)} → {fmt(Math.max(0, me.budget - offerAmount))}
                      </Text>
                      <Text style={[s.dim, { marginTop: 3 }]}>
                        {Lx('Haftalık maaş yükü', 'Weekly wage bill')} {fmtWage(myWageBill, lang)} → {fmtWage(myWageBill + wageNow, lang)}
                      </Text>
                      {offerAmount > me.budget ? (
                        <Text style={{ color: C.warn, fontWeight: '700', marginTop: 4 }}>⚠️ {Lx('Teklif mevcut bütçeni aşıyor', 'Offer exceeds your current budget')}</Text>
                      ) : null}
                    </View>

                    <View style={[s.card, { marginHorizontal: 0, marginTop: 8, backgroundColor: C.bg }]}>
                      <Text style={[s.dim, { fontWeight: '800', color: C.accent }]}>{Lx('TRANSFER TEKLİFİN', 'YOUR OFFER')}</Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 }}>
                        <Pressable onPress={() => { setOfferFeedback(''); setOfferAmount((v) => Math.max(0.5, +(v - step).toFixed(1))); }} style={[s.miniGhost, { paddingHorizontal: 16, paddingVertical: 10 }]}>
                          <Text style={[s.text, { fontWeight: '800' }]}>-{step}</Text>
                        </Pressable>
                        <Text style={{ color: C.accent, fontSize: 24, fontWeight: '800' }}>{fmt(offerAmount)}</Text>
                        <Pressable onPress={() => { setOfferFeedback(''); setOfferAmount((v) => +(v + step).toFixed(1)); }} style={[s.miniGhost, { paddingHorizontal: 16, paddingVertical: 10 }]}>
                          <Text style={[s.text, { fontWeight: '800' }]}>+{step}</Text>
                        </Pressable>
                      </View>
                      <View style={{ flexDirection: 'row', gap: 6, marginTop: 8 }}>
                        {[
                          { l: Lx('Rayiç', 'Value'), v: pl.val },
                          { l: Lx('İstenen', 'Asking'), v: ask },
                          { l: '+10%', v: ask * 1.1 },
                          { l: '+25%', v: ask * 1.25 },
                        ].map((c) => (
                          <Pressable key={c.l} onPress={() => { setOfferFeedback(''); setOfferAmount(Math.max(0.5, Math.round(c.v * 10) / 10)); }} style={[s.miniGhost, { flex: 1, alignItems: 'center', paddingVertical: 7 }]}>
                            <Text style={[s.text, { fontSize: 12, fontWeight: '700' }]}>{c.l}</Text>
                          </Pressable>
                        ))}
                      </View>

                      <View style={{ marginTop: 10 }}>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                          <Text style={s.dim}>{Lx('Kulüp kabul eder', 'Club accepts')}</Text>
                          <Text style={[s.text, { fontWeight: '700' }]}>{clubChance === 1 ? Lx('Kesin', 'Certain') : clubChance === 0 ? Lx('Reddeder', 'Rejects') : `~%${Math.round(clubChance * 100)}`}</Text>
                        </View>
                        {bar(clubChance, clubChance >= 1 ? C.good : clubChance > 0 ? '#F59E0B' : C.warn)}
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
                          <Text style={s.dim}>{Lx('Oyuncu ikna olur', 'Player agrees')}</Text>
                          <Text style={[s.text, { fontWeight: '700' }]}>~%{Math.round(playerChance * 100)}</Text>
                        </View>
                        {bar(playerChance, playerChance >= 0.7 ? C.good : '#F59E0B')}
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
                          <Text style={[s.text, { fontWeight: '800' }]}>{Lx('Toplam başarı şansı', 'Overall chance')}</Text>
                          <Text style={{ color: totalColor, fontWeight: '800' }}>~%{Math.round(total * 100)}</Text>
                        </View>
                        {bar(total, totalColor)}
                      </View>
                      <Text style={[s.dim, { fontSize: 11, marginTop: 8 }]}>
                        {tw.open
                          ? Lx('Anlaşma sağlanırsa oyuncu bu transfer döneminde kadroya katılır.', 'If agreed, the player joins in this transfer window.')
                          : Lx('Anlaşma sağlanırsa oyuncu bir sonraki transfer döneminde kadroya katılır.', 'If agreed, the player joins in the next transfer window.')}
                      </Text>
                    </View>

                  </ScrollView>
                  <View style={{ paddingTop: 6, borderTopWidth: 1, borderTopColor: C.line, marginTop: 6 }}>
                    {!!offerFeedback && <Text style={[s.dim, { color: C.warn, marginBottom: 4, fontWeight: '700' }]}>{offerFeedback}</Text>}
                    <Btn label={trText(lang, 'trOfferBtn')} color={C.good} onPress={submitFutureOffer} />
                    <Btn ghost label={trText(lang, 'cancelBtn')} onPress={() => setOfferModal(null)} />
                  </View>
                </View>
              );
            })()}
          </View>
        </Modal>

        <ScrollView ref={mainScrollRef} contentContainerStyle={{ paddingBottom: 240 }} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
          <View style={s.header}>
            <TeamShield teamName={me.name} size={46} leagueId={league.id} />
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text style={s.title}>{me.name}</Text>
                {activeSlot !== null && <Text style={s.slotPill}>S{activeSlot + 1}</Text>}
              </View>
              <Text style={s.dim}>S{g.season} • {trText(lang, 'fixWeekShort')}{Math.min(g.week + 1, totalWeeks)}/{totalWeeks} • #{pos}</Text>
              <Text style={s.dim}>{fmt(me.budget)} • -{fmt(myWageBill)}/{wkU}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={s.dim}>{trText(lang, 'boardTrustLabel')} %{Math.round(g.trust)} •</Text>
                <StarRating value={mgrStars} size={12} />
              </View>
              {(() => {
                const liveTargetSpec = computeTeamSeasonTarget(league, { name: me.name, rating: me.rating }, activeQuota);
                return (
                  <Text style={[s.dim, { color: C.accent, fontSize: 11, marginTop: 2 }]} numberOfLines={1}>
                    {tSeasonTargetLabel(lang, liveTargetSpec)} (#{liveTargetSpec.targetRank})
                  </Text>
                );
              })()}
              <View style={s.bar}>
                <View style={[s.barFill, { width: `${g.trust}%`, backgroundColor: g.trust < 30 ? C.warn : C.accent }]} />
              </View>
            </View>
            <View style={{ alignItems: 'flex-end', gap: 6 }}>
              <Pressable onPress={goMainMenu} style={s.miniGhost}>
                <Text style={[s.dim, { color: C.text, fontWeight: '600' }]}>{trText(lang, 'mainMenu')}</Text>
              </Pressable>
              <Pressable onPress={manualSave} style={{ paddingHorizontal: 4, paddingVertical: 2 }}>
                <Text style={[s.dim, { color: saveToast ? C.good : C.dim, fontSize: 12 }]}>{saveToast || trText(lang, 'saveBtn')}</Text>
              </Pressable>
            </View>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.tabWrap}>
            {tabs.map(([k, label]) => (
              <Chip key={k} label={label} on={tab === k} onPress={() => { setTab(k); setMsg(''); setHint(''); }} />
            ))}
          </ScrollView>

          <View style={{ paddingHorizontal: 16 }}>
            {tab === 'ana' && (
              <>
                {activeOffers.length > 0 && (
                  <View style={[s.card, { marginHorizontal: 0, marginBottom: 12, borderColor: C.accent, borderWidth: 1 }]}>
                    <Text style={[s.title, { fontSize: 15, color: C.accent }]}>📩 {lang === 'tr' ? 'Transfer Teklifi' : 'Transfer Offer'} ({activeOffers.length})</Text>
                    {activeOffers.slice(0, 3).map((o) => {
                      const pl = me.players.find((x) => x.id === o.playerId);
                      return (
                        <Text key={o.id} style={[s.text, { marginTop: 6, fontSize: 13 }]}>
                          {o.club}{lang === 'tr' ? `, ${pl?.name || ''} için ${fmt(o.amount)} ${o.intent === 'loan' ? 'kiralık' : 'satın alma'} teklifi yaptı.` : ` offers ${fmt(o.amount)} (${o.intent === 'loan' ? 'loan' : 'transfer'}) for ${pl?.name || ''}.`}
                        </Text>
                      );
                    })}
                    <Btn label={lang === 'tr' ? 'Transfer sekmesinde incele' : 'Review in Transfers'} onPress={() => { setTab('transfer'); setMsg(''); setHint(''); }} />
                  </View>
                )}
                {inBreak && g.phase === 'summer' && (() => {
                  const grade = g.profile.lastGrade;
                  const done = g.profile.campSeason === g.season;
                  const Lc = (a: string, b: string) => (lang === 'tr' ? a : b);
                  const odds = grade ? CAMP_ODDS[grade] : null;
                  const oddsText = !odds ? '' : grade === 'A' ? Lc('%100 +1 yıldız', '100% +1 star')
                    : grade === 'B' ? Lc('%75 +1 yıldız • %25 +½ yıldız', '75% +1 star • 25% +½ star')
                    : grade === 'C' ? Lc('%50 +½ yıldız • %50 yıldız yok', '50% +½ star • 50% none')
                    : grade === 'D' ? Lc('%25 +½ yıldız • %75 yıldız yok', '25% +½ star • 75% none')
                    : Lc('Yıldız kazanılamaz', 'No star can be gained');
                  return (
                    <View style={[s.card, { marginHorizontal: 0, marginBottom: 12 }]}>
                      <Text style={[s.title, { fontSize: 15, color: '#F59E0B' }]}>🏕️ {Lc('Antrenörlük Kampı', 'Coaching Camp')}</Text>
                      {g.season < 2 || !grade ? (
                        <Text style={[s.dim, { marginTop: 6 }]}>{Lc('İlk yaz transfer sezonunda kampa katılamazsın. Gelecek yaz, geçen sezonun notuna göre yıldız kazanabilirsin.', 'You cannot join the camp in the first summer. Next summer you can earn stars based on your season grade.')}</Text>
                      ) : done ? (
                        <Text style={[s.text, { marginTop: 6 }]}>
                          {Lc('Bu yaz kampa katıldın: ', 'You attended this summer: ')}{(g.profile.campGain || 0) > 0 ? Lc(`+${g.profile.campGain} yıldız kazandın!`, `+${g.profile.campGain} star gained!`) : Lc('yıldız kazanamadın.', 'no star gained.')}
                        </Text>
                      ) : (
                        <>
                          <Text style={[s.text, { marginTop: 6 }]}>{Lc('Geçen sezon notun', 'Last season grade')}: <Text style={{ fontWeight: '900', fontSize: 18, color: C.accent }}>{grade}</Text></Text>
                          <Text style={[s.dim, { marginTop: 2 }]}>{oddsText}</Text>
                          <Btn label={Lc('Kampa Katıl', 'Join the Camp')} color="#F59E0B" onPress={attendCamp} />
                        </>
                      )}
                    </View>
                  );
                })()}
            <View style={[s.card, { marginHorizontal: 0 }]}>
              {finished ? (
              <>
                <Text style={s.title}>S{g.season} • 🏆 {table[0]?.name || me.name}</Text>
                <Text style={[s.dim, { marginTop: 4 }]}>#{pos} ({exp})</Text>
                <Btn label={inRelZone ? `S${g.season}` : `${me.name} • S${g.season + 1}`} onPress={() => newSeason()} />
              </>
            ) : inIntlBreak ? (
              <>
                <Text style={[s.title, { color: '#FACC15' }]}>🌍 {trText(lang, 'intlBreakBanner')}</Text>
                <Text style={[s.dim, { marginTop: 4 }]}>{trText(lang, 'intlBreakDesc')}</Text>
                <Btn label={trText(lang, 'intlBreakPlayBtn')} color="#FACC15" onPress={playIntlBreak} />
              </>
            ) : inBreak ? (
              <>
                <Text style={[s.title, { color: C.good }]}>{tw.label}</Text>
                <Text style={[s.dim, { marginTop: 4 }]}>{tw.detail}</Text>
                <Btn label={trText(lang, 'advanceBreakBtn')} color={C.good} onPress={advanceBreakWeek} />
              </>
            ) : pendingEuro && euroOpp && g.euro ? (
              <>
                <Text style={[s.dim, { color: CUP_META[g.euro.cup].color, fontWeight: '700' }]}>{tCupName(lang, g.euro.cup)} • {pendingEuro.stage}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 }}>
                  <TeamShield teamName={nameOf(pendingEuro.home)} size={28} />
                  <Text style={[s.title, { flex: 1, fontSize: 16 }]} numberOfLines={1}>{nameOf(pendingEuro.home)} - {nameOf(pendingEuro.away)}</Text>
                  <TeamShield teamName={nameOf(pendingEuro.away)} size={28} />
                </View>
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                  <View style={{ flex: 1 }}>
                    <Pressable onPress={() => currentMatchOppId && setAnalysisTeamId(currentMatchOppId)} style={[s.miniGhost, { alignItems: 'center', paddingVertical: 12 }]}>
                      <Text style={[s.text, { fontWeight: '700', fontSize: 14 }]}>{trText(lang, 'oppAnalysis')}</Text>
                    </Pressable>
                  </View>
                  <View style={{ flex: 1.5 }}>
                    <Pressable onPress={startEuroLive} style={[s.btn, { marginTop: 0, backgroundColor: CUP_META[g.euro.cup].color }]}>
                      <Text style={s.btnText}>{trText(lang, 'playCup')}</Text>
                    </Pressable>
                  </View>
                </View>
              </>
            ) : pendingCup && cupOpp && g.cup ? (
              <>
                <Text style={[s.dim, { color: DOM_COLOR, fontWeight: '700' }]}>{tLeagueCupName(lang, league)} • {pendingCup.stage}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 }}>
                  <TeamShield teamName={nameOf(pendingCup.home)} size={28} leagueId={league.id} />
                  <Text style={[s.title, { flex: 1, fontSize: 16 }]} numberOfLines={1}>{nameOf(pendingCup.home)} - {nameOf(pendingCup.away)}</Text>
                  <TeamShield teamName={nameOf(pendingCup.away)} size={28} leagueId={league.id} />
                </View>
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                  <View style={{ flex: 1 }}>
                    <Pressable onPress={() => currentMatchOppId && setAnalysisTeamId(currentMatchOppId)} style={[s.miniGhost, { alignItems: 'center', paddingVertical: 12 }]}>
                      <Text style={[s.text, { fontWeight: '700', fontSize: 14 }]}>{trText(lang, 'oppAnalysis')}</Text>
                    </Pressable>
                  </View>
                  <View style={{ flex: 1.5 }}>
                    <Pressable onPress={startCupLive} style={[s.btn, { marginTop: 0, backgroundColor: DOM_COLOR }]}>
                      <Text style={s.btnText}>{trText(lang, 'playCup')}</Text>
                    </Pressable>
                  </View>
                </View>
              </>
            ) : (
              <>
                {next && opp && (
                  <>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <TeamShield teamName={nameOf(next.home)} size={28} leagueId={league.id} />
                      <Text style={[s.title, { flex: 1, fontSize: 16 }]} numberOfLines={1}>{nameOf(next.home)} - {nameOf(next.away)}</Text>
                      <TeamShield teamName={nameOf(next.away)} size={28} leagueId={league.id} />
                    </View>
                    <Text style={[s.dim, { marginTop: 6 }]}>
                      OVR {teamPower(me).toFixed(1)} vs {teamPower(opp).toFixed(1)} • {formOf(opp.id) || '-'}
                    </Text>
                  </>
                )}
                {problem && <Text style={[s.dim, { color: C.warn, marginTop: 6 }]}>{problem}</Text>}
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                  {currentMatchOppId && (
                    <View style={{ flex: 1 }}>
                      <Pressable onPress={() => setAnalysisTeamId(currentMatchOppId)} style={[s.miniGhost, { alignItems: 'center', paddingVertical: 12 }]}>
                        <Text style={[s.text, { fontWeight: '700', fontSize: 14 }]}>{trText(lang, 'oppAnalysis')}</Text>
                      </Pressable>
                    </View>
                  )}
                  <View style={{ flex: 1.5 }}>
                    <Pressable onPress={startLeagueLive} style={[s.btn, { marginTop: 0 }]}>
                      <Text style={s.btnText}>{trText(lang, 'playWeek')}</Text>
                    </Pressable>
                  </View>
                </View>
              </>
            )}
            </View>

            {(() => {
              if (finished || inBreak || inIntlBreak) return null;
              const up = pendingEuro && euroOpp
                ? { kind: 'euro' as const, m: pendingEuro, o: euroOpp }
                : pendingCup && cupOpp
                  ? { kind: 'cup' as const, m: pendingCup, o: cupOpp }
                  : next && opp
                    ? { kind: 'league' as const, m: next, o: opp }
                    : null;
              if (!up) return null;
              const iHome = up.m.home === me.id;
              const md = buildMatchDayFor(up.kind, up.m, me, up.o, iHome, up.m.stage === 'Final' && up.kind !== 'league');
              const pctNum = Math.round(md.attendancePct * 100);
              const Lx = (a: string, b: string) => (lang === 'tr' ? a : b);
              return (
                <View style={[s.card, { marginHorizontal: 0, marginTop: 12 }]}>
                  <Text style={[s.title, { fontSize: 16, color: C.accent }]}>📍 {Lx('Maç Günü', 'Match Day')}</Text>
                  <Text style={[s.dim, { marginTop: 4 }]}>
                    {md.venue} • {Lx('Kapasite', 'Capacity')} {md.capacity.toLocaleString()}
                  </Text>

                  <Text style={[s.text, { fontWeight: '800', marginTop: 10 }]}>👥 {Lx('Seyirci', 'Attendance')}: {md.attendance.toLocaleString()} (%{pctNum})</Text>
                  <View style={s.bar}>
                    <View style={[s.barFill, { width: `${pctNum}%`, backgroundColor: pctNum < 50 ? C.warn : C.good }]} />
                  </View>
                  {md.reasons.map((r, ix) => (
                    <Text key={ix} style={{ fontSize: 12, marginTop: 2, color: r.delta >= 0 ? C.good : C.warn }}>
                      {r.delta >= 0 ? '▲' : '▼'} {r.label} ({r.delta >= 0 ? '+' : ''}{Math.round(r.delta * 100)}%)
                    </Text>
                  ))}
                  {!iHome && up.kind !== 'league' ? null : null}

                  <Text style={[s.text, { fontWeight: '800', marginTop: 12 }]}>{md.weather.icon} {Lx('Hava', 'Weather')}: {md.weather.label}, {md.weather.temp}°C</Text>
                  <Text style={[s.dim, { marginTop: 2 }]}>{md.weather.note}</Text>

                  <Text style={[s.text, { fontWeight: '800', marginTop: 12 }]}>🧑‍⚖️ {Lx('Hakem', 'Referee')}: {md.referee.name}</Text>
                  <Text style={[s.dim, { marginTop: 2 }]}>
                    🟨 {md.referee.avgYellow}/{Lx('maç', 'game')} • 🟥 {md.referee.avgRed}/{Lx('maç', 'game')} • 🥅 {Lx('penaltı', 'pens')} {md.referee.avgPen}/{Lx('maç', 'game')}
                  </Text>
                  <Text style={[s.dim, { marginTop: 2 }]}>
                    {Lx('Kart eğilimi', 'Card tendency')}: <Text style={{ color: md.referee.cardTend >= 1.15 ? C.warn : C.text, fontWeight: '700' }}>{md.referee.cardLabel}</Text>
                    {' • '}{Lx('Penaltı eğilimi', 'Penalty tendency')}: <Text style={{ color: md.referee.penTend >= 1.15 ? C.warn : C.text, fontWeight: '700' }}>{md.referee.penLabel}</Text>
                  </Text>

                </View>
              );
            })()}

              </>
            )}

            {/* 1. LİG */}
            {tab === 'lig' && (
              <>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
                  <View style={s.chipWrap}>
                    <Chip label={trText(lang, 'secTable')} on={leagueSection === 'tablo'} onPress={() => setLeagueSection('tablo')} />
                    <Chip label={trText(lang, 'secFixtures')} on={leagueSection === 'fikstur'} onPress={() => setLeagueSection('fikstur')} />
                    <Chip label={trText(lang, 'secGoals')} on={leagueSection === 'gol'} onPress={() => setLeagueSection('gol')} />
                    <Chip label={trText(lang, 'secAssists')} on={leagueSection === 'asist'} onPress={() => setLeagueSection('asist')} />
                  </View>
                </ScrollView>

                {leagueSection === 'tablo' && (
                  <StandingsTable
                    rows={table}
                    highlightTeamId={me.id}
                    onSelectTeam={(teamId) => setInspectTeamId(teamId)}
                    getZoneColor={zoneColor}
                    leagueId={league.id}
                  />
                )}

                {leagueSection === 'fikstur' && (() => {
                  const maxWeek = Math.max(0, totalWeeks - 1);
                  const nowWeek = Math.min(Math.max(g.week, 0), maxWeek);
                  const center = Math.min(Math.max(leagueFixCenter ?? nowWeek, 0), maxWeek);
                  const weekList = leagueFixtureWeeks(center, totalWeeks);
                  return (
                    <>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, gap: 8 }}>
                        <Pressable
                          disabled={weekList[0] <= 0}
                          onPress={() => setLeagueFixCenter(Math.max(1, center - 3))}
                          style={[s.miniGhost, weekList[0] <= 0 && { opacity: 0.35 }]}
                        >
                          <Text style={s.text}>{trText(lang, 'fixEarlier')}</Text>
                        </Pressable>
                        <Pressable
                          disabled={center === nowWeek}
                          onPress={() => setLeagueFixCenter(null)}
                          style={[s.miniGhost, center === nowWeek && { opacity: 0.35 }]}
                        >
                          <Text style={s.text}>{trText(lang, 'fixBackNow')}</Text>
                        </Pressable>
                        <Pressable
                          disabled={weekList[weekList.length - 1] >= maxWeek}
                          onPress={() => setLeagueFixCenter(Math.min(maxWeek - 1, center + 3))}
                          style={[s.miniGhost, weekList[weekList.length - 1] >= maxWeek && { opacity: 0.35 }]}
                        >
                          <Text style={s.text}>{trText(lang, 'fixLater')}</Text>
                        </Pressable>
                      </View>
                      {weekList.map((w) => {
                        const rel = w === nowWeek - 1 ? 'fixPrevWeek' : w === nowWeek ? 'fixThisWeek' : w === nowWeek + 1 ? 'fixNextWeek' : null;
                        const weekMatches = g.matches.filter((m) => m.week === w);
                        const title = `${rel ? trText(lang, rel) + ' • ' : ''}${trText(lang, 'fixWeekN', { n: w + 1 })}`;
                        return (
                          <View key={`lfw-${w}`} style={[s.card, { marginHorizontal: 0, marginBottom: 12, padding: 10 }, w === nowWeek && { borderColor: C.good }]}>
                            <Text style={[s.title, { fontSize: 14, marginBottom: 6, color: w === nowWeek ? C.good : C.text }]}>{title}</Text>
                            {weekMatches.length === 0 && <Text style={s.dim}>{trText(lang, 'fixNoMatches')}</Text>}
                            {weekMatches.map((m) => {
                              const played = m.hg !== undefined && m.ag !== undefined;
                              const mine = m.home === me.id || m.away === me.id;
                              const homeName = nameOf(m.home);
                              const awayName = nameOf(m.away);
                              return (
                                <View
                                  key={`${m.week}-${m.home}-${m.away}`}
                                  style={{
                                    flexDirection: 'row',
                                    alignItems: 'center',
                                    gap: 6,
                                    paddingVertical: 5,
                                    paddingHorizontal: 4,
                                    borderRadius: 6,
                                    backgroundColor: mine ? C.currentBg : 'transparent',
                                  }}
                                >
                                  <Pressable onPress={() => setInspectTeamId(m.home)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                    <TeamShield teamName={homeName} size={24} leagueId={league.id} />
                                    <Text style={[s.text, { flex: 1, fontSize: 12, fontWeight: m.home === me.id ? '800' : '500' }]} numberOfLines={1}>{homeName}</Text>
                                  </Pressable>
                                  <Text style={{ minWidth: 44, textAlign: 'center', fontWeight: '800', fontSize: 13, color: played ? C.accent : C.dim }}>
                                    {played ? `${m.hg}-${m.ag}` : 'vs'}
                                  </Text>
                                  <Pressable onPress={() => setInspectTeamId(m.away)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 6 }}>
                                    <Text style={[s.text, { flex: 1, fontSize: 12, textAlign: 'right', fontWeight: m.away === me.id ? '800' : '500' }]} numberOfLines={1}>{awayName}</Text>
                                    <TeamShield teamName={awayName} size={24} leagueId={league.id} />
                                  </Pressable>
                                </View>
                              );
                            })}
                          </View>
                        );
                      })}
                    </>
                  );
                })()}

                {leagueSection === 'gol' && scorers.map((p, idx) => (
                  <View key={p.id} style={s.row}>
                    <Text style={[s.cellN, { color: idx < 3 ? C.accent : C.dim, fontWeight: '700' }]}>{idx + 1}</Text>
                    <Text style={[s.cellName, s.text]} numberOfLines={1}>{p.name} <Text style={s.dim}>({p.team})</Text></Text>
                    <Text style={[s.cell, { color: C.accent, fontWeight: '800' }]}>{p.goals}</Text>
                  </View>
                ))}

                {leagueSection === 'asist' && assisters.map((p, idx) => (
                  <View key={p.id} style={s.row}>
                    <Text style={[s.cellN, { color: idx < 3 ? C.good : C.dim, fontWeight: '700' }]}>{idx + 1}</Text>
                    <Text style={[s.cellName, s.text]} numberOfLines={1}>{p.name} <Text style={s.dim}>({p.team})</Text></Text>
                    <Text style={[s.cell, { color: C.good, fontWeight: '800' }]}>{p.assists}</Text>
                  </View>
                ))}
              </>
            )}

            {/* 2. ULUSAL KUPA */}
            {tab === 'ulusal' && (
              <>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
                  <View style={s.chipWrap}>
                    <Chip label={trText(lang, 'secCup')} on={cupSection === 'kupa'} onPress={() => setCupSection('kupa')} />
                    <Chip label={trText(lang, 'secGoals')} on={cupSection === 'gol'} onPress={() => setCupSection('gol')} />
                    <Chip label={trText(lang, 'secAssists')} on={cupSection === 'asist'} onPress={() => setCupSection('asist')} />
                  </View>
                </ScrollView>
                {cupSection === 'kupa' && g.cup && (
                  <View style={[s.card, { marginHorizontal: 0, borderColor: DOM_COLOR }]}>
                    <Text style={[s.title, { color: DOM_COLOR }]}>{tLeagueCupName(lang, league)}</Text>
                    {g.cup.matches.map((m, i) => {
                      const played = m.hg !== undefined && m.ag !== undefined;
                      const pen = m.penH !== undefined && m.penA !== undefined ? ` (${m.penH}-${m.penA}P)` : '';
                      return (
                        <View key={i} style={s.row}>
                          <Text style={[s.dim, { width: 92, fontSize: 12 }]}>{m.stage}{m.leg ? ` (${m.leg})` : ''}</Text>
                          <Text style={[s.cellName, s.text]} numberOfLines={1}>{nameOf(m.home)} - {nameOf(m.away)}</Text>
                          <Text style={[s.text, { fontWeight: '700' }]}>{played ? `${m.hg}-${m.ag}${pen}` : `${trText(lang, 'fixWeekShort')}${m.week + 1}`}</Text>
                        </View>
                      );
                    })}
                  </View>
                )}
                {cupSection === 'gol' && cupScorers.map((p, idx) => (
                  <View key={p.id} style={s.row}>
                    <Text style={[s.cellN, s.dim]}>{idx + 1}</Text>
                    <Text style={[s.cellName, s.text]}>{p.name} ({p.team})</Text>
                    <Text style={[s.cell, { color: DOM_COLOR, fontWeight: '800' }]}>{p.cupGoals}</Text>
                  </View>
                ))}
                {cupSection === 'asist' && cupAssisters.map((p, idx) => (
                  <View key={p.id} style={s.row}>
                    <Text style={[s.cellN, s.dim]}>{idx + 1}</Text>
                    <Text style={[s.cellName, s.text]}>{p.name} ({p.team})</Text>
                    <Text style={[s.cell, { color: C.good, fontWeight: '800' }]}>{p.cupAssists}</Text>
                  </View>
                ))}
              </>
            )}

            {/* 3. AVRUPA MACERASI */}
            {tab === 'avrupa' && (
              <>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
                  <View style={s.chipWrap}>
                    <Chip label={trText(lang, 'secTable')} on={euroSection === 'kupa'} onPress={() => setEuroSection('kupa')} />
                    <Chip label={trText(lang, 'secFixtures')} on={euroSection === 'fikstur'} onPress={() => setEuroSection('fikstur')} />
                    <Chip label={trText(lang, 'secGoals')} on={euroSection === 'gol'} onPress={() => setEuroSection('gol')} />
                    <Chip label={trText(lang, 'secAssists')} on={euroSection === 'asist'} onPress={() => setEuroSection('asist')} />
                  </View>
                </ScrollView>
                {euroSection === 'kupa' && (
                  g.euro ? (
                    <>
                      <View style={[s.card, { marginHorizontal: 0, marginBottom: 12, borderColor: CUP_META[g.euro.cup].color }]}>
                        <Text style={[s.title, { color: CUP_META[g.euro.cup].color }]}>{tCupName(lang, g.euro.cup)}</Text>
                      </View>
                      <StandingsTable
                        rows={euroLeagueStandings}
                        highlightTeamId={me.id}
                        onSelectTeam={(teamId) => setInspectTeamId(teamId)}
                        ptsColor={CUP_META[g.euro.cup].color}
                        getZoneColor={(rank) => (rank <= 8 ? CUP_META[g.euro!.cup].color : rank <= 24 ? C.sec : undefined)}
                      />
                    </>
                  ) : <Text style={s.dim}>-</Text>
                )}
                {euroSection === 'fikstur' && (g.euro ? (() => {
                  const euroColor = CUP_META[g.euro.cup].color;
                  const allEuro = [...g.euro.leagueMatches, ...g.euro.knockout];
                  const euroWeeks = Array.from(new Set(allEuro.map((m) => m.week))).sort((a, b) => a - b);
                  if (euroWeeks.length === 0) return <Text style={s.dim}>-</Text>;
                  const idxThis = euroWeeks.indexOf(g.week);
                  const idxUpcoming = euroWeeks.findIndex((w) => w > g.week);
                  const nowIdx = idxThis >= 0 ? idxThis : idxUpcoming >= 0 ? idxUpcoming : euroWeeks.length - 1;
                  const maxIdx = euroWeeks.length - 1;
                  const center = Math.min(Math.max(euroFixCenter ?? nowIdx, 0), maxIdx);
                  const idxList = leagueFixtureWeeks(center, euroWeeks.length);
                  const upcomingWeek = idxUpcoming >= 0 ? euroWeeks[idxUpcoming] : -1;
                  return (
                    <>
                      <View style={[s.card, { marginHorizontal: 0, marginBottom: 12, borderColor: euroColor }]}>
                        <Text style={[s.title, { color: euroColor }]}>{tCupName(lang, g.euro.cup)}</Text>
                      </View>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, gap: 8 }}>
                        <Pressable
                          disabled={idxList[0] <= 0}
                          onPress={() => setEuroFixCenter(Math.max(1, center - 3))}
                          style={[s.miniGhost, idxList[0] <= 0 && { opacity: 0.35 }]}
                        >
                          <Text style={s.text}>{trText(lang, 'fixEarlier')}</Text>
                        </Pressable>
                        <Pressable
                          disabled={center === nowIdx}
                          onPress={() => setEuroFixCenter(null)}
                          style={[s.miniGhost, center === nowIdx && { opacity: 0.35 }]}
                        >
                          <Text style={s.text}>{trText(lang, 'fixBackNow')}</Text>
                        </Pressable>
                        <Pressable
                          disabled={idxList[idxList.length - 1] >= maxIdx}
                          onPress={() => setEuroFixCenter(Math.min(maxIdx - 1, center + 3))}
                          style={[s.miniGhost, idxList[idxList.length - 1] >= maxIdx && { opacity: 0.35 }]}
                        >
                          <Text style={s.text}>{trText(lang, 'fixLater')}</Text>
                        </Pressable>
                      </View>
                      {idxList.map((ix) => {
                        const w = euroWeeks[ix];
                        const rel = w < g.week ? 'fixPrevWeek' : w === g.week ? 'fixThisWeek' : w === upcomingWeek ? 'fixNextWeek' : null;
                        const weekMatches = allEuro.filter((m) => m.week === w);
                        const stages = Array.from(new Set(weekMatches.map((m) => (m.stage === 'Lig' ? `MD ${(m.round ?? 0) + 1}` : `${m.stage}${m.leg ? ` (${m.leg})` : ''}`))));
                        const title = `${rel ? trText(lang, rel) + ' • ' : ''}${trText(lang, 'fixWeekN', { n: w + 1 })}${stages.length ? ' • ' + stages.join(' / ') : ''}`;
                        return (
                          <View key={`efw-${w}`} style={[s.card, { marginHorizontal: 0, marginBottom: 12, padding: 10 }, w === g.week && { borderColor: euroColor }]}>
                            <Text style={[s.title, { fontSize: 14, marginBottom: 6, color: w === g.week ? euroColor : C.text }]}>{title}</Text>
                            {weekMatches.map((m, mi) => {
                              const played = m.hg !== undefined && m.ag !== undefined;
                              const mine = m.home === me.id || m.away === me.id;
                              const pen = m.penH !== undefined && m.penA !== undefined ? ` (${m.penH}-${m.penA}P)` : '';
                              const homeName = nameOf(m.home);
                              const awayName = nameOf(m.away);
                              return (
                                <View
                                  key={`${m.week}-${m.home}-${m.away}-${m.leg ?? 0}-${mi}`}
                                  style={{
                                    flexDirection: 'row',
                                    alignItems: 'center',
                                    gap: 6,
                                    paddingVertical: 5,
                                    paddingHorizontal: 4,
                                    borderRadius: 6,
                                    backgroundColor: mine ? C.currentBg : 'transparent',
                                  }}
                                >
                                  <Pressable onPress={() => setInspectTeamId(m.home)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                    <TeamShield teamName={homeName} size={24} leagueId={league.id} />
                                    <Text style={[s.text, { flex: 1, fontSize: 12, fontWeight: m.home === me.id ? '800' : '500' }]} numberOfLines={1}>{homeName}</Text>
                                  </Pressable>
                                  <Text style={{ minWidth: 52, textAlign: 'center', fontWeight: '800', fontSize: 13, color: played ? euroColor : C.dim }}>
                                    {played ? `${m.hg}-${m.ag}${pen}` : 'vs'}
                                  </Text>
                                  <Pressable onPress={() => setInspectTeamId(m.away)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 6 }}>
                                    <Text style={[s.text, { flex: 1, fontSize: 12, textAlign: 'right', fontWeight: m.away === me.id ? '800' : '500' }]} numberOfLines={1}>{awayName}</Text>
                                    <TeamShield teamName={awayName} size={24} leagueId={league.id} />
                                  </Pressable>
                                </View>
                              );
                            })}
                          </View>
                        );
                      })}
                    </>
                  );
                })() : <Text style={s.dim}>-</Text>)}

                {euroSection === 'gol' && euroScorers.map((p, idx) => (
                  <View key={p.id} style={s.row}><Text style={[s.cellN, s.dim]}>{idx + 1}</Text><Text style={[s.cellName, s.text]}>{p.name} ({p.team})</Text><Text style={[s.cell, { color: C.accent, fontWeight: '800' }]}>{p.euGoals}</Text></View>
                ))}
                {euroSection === 'asist' && euroAssisters.map((p, idx) => (
                  <View key={p.id} style={s.row}><Text style={[s.cellN, s.dim]}>{idx + 1}</Text><Text style={[s.cellName, s.text]}>{p.name} ({p.team})</Text><Text style={[s.cell, { color: C.good, fontWeight: '800' }]}>{p.euAssists}</Text></View>
                ))}
              </>
            )}

            {/* 4. OYUN PLANI */}
            {tab === 'dizilis' && (() => {
              const roleMeta = SET_PIECE_META.find((r) => r.key === activeSetPieceRole) || SET_PIECE_META[0];
              const selectedRoleIds = me.setPieces?.[activeSetPieceRole] || [];
              const squadSorted = [...me.players].filter((p) => p.loanStatus !== 'loaned_out').sort((a, b) => (me.xi.includes(b.id) ? 1 : 0) - (me.xi.includes(a.id) ? 1 : 0) || b.rating - a.rating);
              return (
                <>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
                    <View style={s.chipWrap}>
                      <Chip label={trText(lang, 'secForm')} on={planSection === 'formasyon'} onPress={() => { setPlanSection('formasyon'); setHint(''); }} />
                      <Chip label={trText(lang, 'secTactics')} on={planSection === 'taktikler'} onPress={() => { setPlanSection('taktikler'); setHint(''); }} />
                      <Chip label={trText(lang, 'secRoles')} on={planSection === 'takimrolu'} onPress={() => { setPlanSection('takimrolu'); setHint(''); }} />
                    </View>
                  </ScrollView>
                  {!!hint && <Text style={[s.dim, { color: C.warn, marginBottom: 10 }]}>{hint}</Text>}

                  {planSection === 'formasyon' && (
                    <>
                      <View style={[s.chipWrap, { marginBottom: 8 }]}>
                        {FORMATION_NAMES.map((f) => <Chip key={f} label={f} on={me.formation === f} onPress={() => changeFormation(f)} />)}
                      </View>
                      <Pitch team={me} lang={lang} />
                      <Btn ghost label={trText(lang, 'autoXI')} onPress={() => { updateMe({ xi: buildXI(me.players, me.formation) }); setHint(''); }} />
                      {POS.map((ps) => {
                        const list = me.players.filter((x) => x.pos === ps).sort((a, b) => eff(b) - eff(a));
                        const filledHere = assignedXI.filter((sl) => sl.slotPos === ps && sl.player).length;
                        return (
                          <View key={ps} style={{ marginBottom: 8 }}>
                            <Text style={[s.title, { fontSize: 15, marginVertical: 6 }]}>
                              {tPosName(lang, ps)} ({tPos(lang, ps)}) <Text style={{ color: filledHere === slotsNeeded[ps] ? C.dim : C.warn }}>{filledHere}/{slotsNeeded[ps]}</Text>
                            </Text>
                            {list.map((p) => {
                              const slot = assignedById.get(p.id);
                              const on = !!slot;
                              const tagColor = !on ? C.dim : slot.fit === 'main' ? C.accent : slot.fit === 'sec' ? C.sec : C.red;
                              return (
                                <View key={p.id} style={[s.row, on && { backgroundColor: C.card }]}>
                                  <Pressable onPress={() => toggle(p)} style={{ width: 38, paddingVertical: 4 }}>
                                    <Text style={[s.cellN, { color: tagColor, width: 38, fontWeight: on ? '700' : '400', fontSize: 12 }]}>
                                      {!on ? '+' : slot.fit === 'main' ? '11' : tPos(lang, slot.slotPos)}
                                    </Text>
                                  </Pressable>
                                  <Pressable onPress={() => setPlanDetailId(p.id)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>
                                    <Text style={[s.cellName, !isAvailable(p) ? { color: C.warn } : s.text]} numberOfLines={1}>
                                      {p.name}{p.pos2 ? <Text style={s.dim}> ({tPos(lang, p.pos2)})</Text> : null}
                                      {p.inj > 0 ? ' 🩹' : ''}{p.susp > 0 ? ' 🟥' : ''}
                                    </Text>
                                    <Text style={[s.cell, { color: C.text, fontWeight: '700' }]}>
                                      {on ? Math.round(Math.max(20, eff(p) - fitPenalty(p, slot.slotPos))) : Math.round(eff(p))}
                                    </Text>
                                  </Pressable>
                                </View>
                              );
                            })}
                          </View>
                        );
                      })}
                    </>
                  )}

                  {planSection === 'taktikler' && (
                    <>
                      <View style={s.chipWrap}>
                        {STYLE_NAMES.map((st) => <Chip key={st} label={tStyle(lang, st)} on={me.style === st} onPress={() => updateMe({ style: st })} />)}
                      </View>
                      <View style={[s.card, { marginHorizontal: 0, marginTop: 12 }]}>
                        <Text style={[s.title, { color: C.warn, fontSize: 16 }]}>{lang === 'tr' ? '🛡️ Savunma Sertliği' : '🛡️ Defensive Hardness'}</Text>
                        <View style={[s.chipWrap, { marginTop: 8 }]}>
                          {DEFENSE_LEVELS.map((d) => <Chip key={d} label={tDefHard(lang, d)} on={(me.defHard || 'Orta') === d} onPress={() => updateMe({ defHard: d })} />)}
                        </View>
                        <Text style={[s.dim, { marginTop: 6 }]}>{tDefHardDesc(lang, me.defHard || 'Orta')}</Text>
                      </View>
                      <View style={[s.card, { marginHorizontal: 0, marginTop: 12 }]}>
                        <Text style={[s.title, { color: C.sec, fontSize: 16 }]}>{lang === 'tr' ? '⚡ Pres Yoğunluğu' : '⚡ Pressing Intensity'}</Text>
                        <View style={[s.chipWrap, { marginTop: 8 }]}>
                          {(['Düşük', 'Dengeli', 'Yüksek'] as PressLevel[]).map((pr) => (
                            <Chip key={pr} label={tPress(lang, pr)} on={(me.pressLevel || 'Dengeli') === pr} onPress={() => updateMe({ pressLevel: pr })} />
                          ))}
                        </View>
                        <Text style={[s.dim, { marginTop: 6 }]}>{tPressDesc(lang, me.pressLevel || 'Dengeli')}</Text>
                      </View>
                      <View style={[s.card, { marginHorizontal: 0, marginTop: 12 }]}>
                        <Text style={[s.title, { color: C.accent, fontSize: 16 }]}>{tStyle(lang, me.style)}</Text>
                        <Text style={[s.dim, { marginTop: 6, lineHeight: 20 }]}>{tStyleDesc(lang, me.style)}</Text>
                      </View>
                    </>
                  )}

                  {planSection === 'takimrolu' && (
                    <View style={[s.card, { marginHorizontal: 0 }]}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                        <Text style={[s.title, { fontSize: 16, color: C.accent }]}>{trText(lang, 'secRoles')}</Text>
                        <Pressable onPress={autoFillSetPieces} style={s.miniGhost}><Text style={{ color: C.accent, fontSize: 11, fontWeight: '700' }}>{trText(lang, 'autoBtn')}</Text></Pressable>
                      </View>
                      <View style={[s.chipWrap, { marginBottom: 10 }]}>
                        {SET_PIECE_META.map((rm) => (
                          <Chip key={rm.key} label={tSetPieceLabel(lang, rm.key)} on={activeSetPieceRole === rm.key} onPress={() => setActiveSetPieceRole(rm.key)} />
                        ))}
                      </View>
                      <Text style={[s.dim, { fontSize: 12, marginBottom: 8 }]}>{tSetPieceHint(lang, roleMeta.key)}</Text>
                      {squadSorted.map((pl) => {
                        const orderIdx = selectedRoleIds.indexOf(pl.id);
                        return (
                          <Pressable key={pl.id} onPress={() => toggleSetPieceOrder(activeSetPieceRole, pl.id)} style={[s.row, orderIdx !== -1 && { backgroundColor: C.bg, borderWidth: 1, borderColor: C.accent }]}>
                            <Text style={[s.cellN, { color: orderIdx !== -1 ? C.accent : C.dim, width: 34, fontWeight: '800' }]}>{orderIdx !== -1 ? `#${orderIdx + 1}` : '-'}</Text>
                            <Text style={[s.cellName, s.text]} numberOfLines={1}>{pl.name} ({tPos(lang, pl.pos)} • {tFoot(lang, pl.foot)})</Text>
                            <Text style={[s.cell, s.text, { fontWeight: '700' }]}>{pl.rating}</Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  )}
                </>
              );
            })()}

            {/* 5. TAKIM YÖNETİMİ */}
            {tab === 'kadro' && (
              <>
                {!!msg && <Text style={[s.dim, { color: C.accent, marginBottom: 8, fontWeight: '600' }]}>{msg}</Text>}
                <View style={[s.card, { marginHorizontal: 0, marginBottom: 10 }]}>
                  <Text style={s.text}>{me.players.length}/35 • {fmt(myWageBill)}/{wkU}</Text>
                  <Text style={[s.dim, { marginTop: 4 }]}>
                    {trText(lang, 'sqForSale')}: {saleListedCount} • {trText(lang, 'sqForLoan')}: {loanListedCount} • {trText(lang, 'sqLoanedOut')}: {loanedOutCount} • {trText(lang, 'sqLoanedIn')}: {loanedInCount}
                  </Text>
                </View>
                {POS.flatMap((ps) => me.players.filter((x) => x.pos === ps).sort((a, b) => b.rating - a.rating)).map((p) => {
                  const gainRate = weeklyDevGain(p, p.loanStatus === 'loaned_out', me.staff, me.trainingFocus, trainingFacLvl);
                  const arch = getPlayerArchetype(p, lang);
                  const nat = resolvePlayerNation(p, league.country);
                  return (
                    <Pressable key={p.id} onPress={() => setDetailId(p.id)} style={s.prow}>
                      <View style={{ flex: 1 }}>
                        <Text style={s.text}>
                          <Text style={{ color: C.accent, fontWeight: '700' }}>{tPos(lang, p.pos)}{p.pos2 ? `/${tPos(lang, p.pos2)}` : ''}</Text> {p.name}{' '}
                          <Text style={{ fontWeight: '400' }}>{(nat.flag || '')}</Text> <Text style={{ fontWeight: '700' }}>{tCountryName(lang, nat.countryKey)}</Text>
                          {p.pot && p.age <= 24 ? <Text style={{ color: C.good }}> ({trText(lang, 'acadPotLabel')} {p.pot})</Text> : null}
                        </Text>
                        <Text style={s.dim}>
                          {tPosName(lang, p.pos)} • {p.age}y • {p.height || 180}cm/{p.weight || 75}kg • {tFoot(lang, p.foot)} • <Text style={{ color: ARCHETYPE_TONE_COLOR[arch.tone] }}>{arch.label}</Text> • %{Math.round(p.devProgress ?? 0)} (+{gainRate.toFixed(1)}/{wkU}) • {fmtWage(effectiveWage(p), lang)}/{wkU}
                        </Text>
                      </View>
                      <Text style={[s.text, { fontWeight: '800', width: 34, textAlign: 'right' }]}>{p.rating}</Text>
                    </Pressable>
                  );
                })}
              </>
            )}

            {/* 6. YÖNETİM SEKMESİ */}
            {tab === 'yonetim' && (
              <>
                {!!msg && <Text style={[s.dim, { color: C.accent, marginBottom: 8, fontWeight: '600' }]}>{msg}</Text>}
                <View style={[s.card, { marginHorizontal: 0, marginBottom: 12, borderColor: g.trust < 35 ? C.warn : C.accent }]}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text style={[s.title, { fontSize: 16, color: C.accent }]}>{trText(lang, 'boardTrustLabel')}: %{Math.round(g.trust)}</Text>
                    <Text style={[s.dim, { color: g.trust >= 50 ? C.good : g.trust >= 30 ? C.sec : C.warn, fontWeight: '700' }]}>
                      {Math.round(g.profile.rep)}/100
                    </Text>
                  </View>
                  <View style={s.bar}>
                    <View style={[s.barFill, { width: `${g.trust}%`, backgroundColor: g.trust < 30 ? C.warn : g.trust >= 60 ? C.good : C.accent }]} />
                  </View>
                  <Text style={[s.dim, { marginTop: 8, fontSize: 12 }]}>
                    {tManagerTitle(lang, g.profile.rep)} • {starStr(mgrStars)} • {fmt(me.budget)}
                  </Text>
                  {(() => {
                    const boardTargetSpec = computeTeamSeasonTarget(league, { name: me.name, rating: me.rating }, activeQuota);
                    return (
                      <Text style={[s.text, { marginTop: 6, fontSize: 12, fontWeight: '700', color: C.good }]}>
                        {tSeasonTargetLabel(lang, boardTargetSpec)} (#{boardTargetSpec.targetRank})
                      </Text>
                    );
                  })()}
                  <Text style={[s.dim, { marginTop: 6, fontSize: 12, color: C.text }]}>{trText(lang, 'boardRuleWindow')}</Text>
                  <Text style={[s.dim, { marginTop: 4, fontSize: 12 }]}>{trText(lang, 'boardRuleCriteria')}</Text>
                  <Text style={[s.dim, { marginTop: 4, fontSize: 12, color: C.good }]}>{trText(lang, 'boardRuleImpact')}</Text>
                </View>

                <View style={[s.card, { marginHorizontal: 0, marginBottom: 10 }]}>
                  <Text style={s.title}>{trText(lang, 'boardAcadCard')} • {g.academy.level}/5</Text>
                  <Text style={[s.dim, { marginTop: 4 }]}>{trText(lang, 'boardAcadDesc')}</Text>
                  <Btn
                    label={winReqUsedMap.academy ? trText(lang, 'boardUsed') : g.academy.level >= 5 ? trText(lang, 'boardMax') : `${trText(lang, 'boardAcadCard')} (${fmt(academyUpgradeCost)})`}
                    color={C.good} disabled={!!winReqUsedMap.academy || g.academy.level >= 5}
                    onPress={() => handleBoardRequest('academy')}
                  />
                </View>

                <View style={[s.card, { marginHorizontal: 0, marginBottom: 10 }]}>
                  <Text style={s.title}>{trText(lang, 'boardTrainCard')} • {trainingFacLvl}/5</Text>
                  <Text style={[s.dim, { marginTop: 4 }]}>{trText(lang, 'boardTrainDesc')}</Text>
                  <Btn
                    label={winReqUsedMap.training ? trText(lang, 'boardUsed') : trainingFacLvl >= 5 ? trText(lang, 'boardMax') : `${trText(lang, 'boardTrainCard')} (${fmt(trainingUpgradeCost)})`}
                    color={C.accent} disabled={!!winReqUsedMap.training || trainingFacLvl >= 5}
                    onPress={() => handleBoardRequest('training')}
                  />
                </View>

                <View style={[s.card, { marginHorizontal: 0, marginBottom: 10 }]}>
                  <Text style={s.title}>{trText(lang, 'boardStadCard')} • {stadiumFacLvl}/5</Text>
                  <Text style={[s.dim, { marginTop: 4 }]}>{trText(lang, 'boardStadDesc')}</Text>
                  <Btn
                    label={winReqUsedMap.stadium ? trText(lang, 'boardUsed') : stadiumFacLvl >= 5 ? trText(lang, 'boardMax') : `${trText(lang, 'boardStadCard')} (${fmt(stadiumUpgradeCost)})`}
                    color={C.sec} disabled={!!winReqUsedMap.stadium || stadiumFacLvl >= 5}
                    onPress={() => handleBoardRequest('stadium')}
                  />
                </View>

                <View style={[s.card, { marginHorizontal: 0, marginBottom: 12, borderColor: C.good }]}>
                  <Text style={[s.title, { color: C.good }]}>{trText(lang, 'boardBudgetCard')}</Text>
                  <Text style={[s.dim, { marginTop: 4 }]}>{trText(lang, 'boardBudgetDesc')}</Text>
                  <Btn
                    label={winReqUsedMap.budget ? trText(lang, 'boardUsed') : trText(lang, 'boardBudgetBtn')}
                    color={C.good} disabled={!!winReqUsedMap.budget}
                    onPress={() => handleBoardRequest('budget')}
                  />
                </View>
              </>
            )}

            {/* 7. TEKNİK EKİP & ANTRENMAN */}
            {tab === 'ekip' && (
              <>
                {!!msg && <Text style={[s.dim, { color: C.accent, marginBottom: 8, fontWeight: '600' }]}>{msg}</Text>}
                <View style={[s.card, { marginHorizontal: 0, marginBottom: 14, borderColor: C.good }]}>
                  <Text style={[s.title, { fontSize: 16, color: C.good }]}>{trText(lang, 'staffProgramTitle')}</Text>
                  <Text style={[s.dim, { marginTop: 4, marginBottom: 10 }]}>{trText(lang, 'staffProgramSub')}</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <View style={s.chipWrap}>
                      {TRAINING_PROGRAMS.map((tp) => (
                        <Chip
                          key={tp.focus}
                          label={tTraining(lang, tp.focus)}
                          on={(me.trainingFocus || 'Dengeli') === tp.focus}
                          onPress={() => { updateMe({ trainingFocus: tp.focus }); setMsg(tTraining(lang, tp.focus)); }}
                        />
                      ))}
                    </View>
                  </ScrollView>
                  {(() => {
                    const activeTr = getTrainingMeta(me.trainingFocus);
                    return (
                      <View style={{ marginTop: 10, padding: 10, backgroundColor: C.bg, borderRadius: 8 }}>
                        <Text style={[s.text, { fontWeight: '700', color: C.accent }]}>{tTraining(lang, activeTr.focus)}</Text>
                        <Text style={[s.dim, { marginTop: 3 }]}>{tTrainingDesc(lang, activeTr.focus)}</Text>
                      </View>
                    );
                  })()}
                </View>

                <View style={[s.card, { marginHorizontal: 0, marginBottom: 14 }]}>
                  <Text style={[s.title, { fontSize: 16, color: C.accent, marginBottom: 8 }]}>
                    {trText(lang, 'staffSquadTitle')} ({fmtWage(totalStaffWeeklyWage(me.staff), lang)}/{wkU})
                  </Text>
                  {COACH_ROLES.map((cr) => {
                    const assigned = me.staff?.[cr.role];
                    return (
                      <View key={cr.role} style={[s.card, { marginHorizontal: 0, marginBottom: 8, backgroundColor: C.bg }]}>
                        <Text style={[s.dim, { color: C.accent, fontWeight: '800', fontSize: 12 }]}>{tCoachRole(lang, cr.role)}</Text>
                        {assigned ? (
                          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
                            <View style={{ flex: 1 }}>
                              <Text style={[s.text, { fontWeight: '700' }]}>{assigned.name} <Text style={{ color: C.accent }}>{starStr(assigned.stars)}</Text></Text>
                              <Text style={s.dim}>{assigned.age}y • {fmtWage(assigned.wage, lang)}/{wkU}</Text>
                            </View>
                            <Pressable onPress={() => dismissCoach(cr.role)} style={[s.miniGhost, { borderColor: C.warn }]}>
                              <Text style={{ color: C.warn, fontWeight: '700', fontSize: 12 }}>X</Text>
                            </Pressable>
                          </View>
                        ) : <Text style={[s.dim, { marginTop: 4 }]}>-</Text>}
                        <Text style={[s.dim, { fontSize: 11, marginTop: 4 }]}>{tCoachBonus(lang, cr.role)}</Text>
                      </View>
                    );
                  })}
                </View>

                <Text style={[s.title, { fontSize: 16, marginBottom: 8 }]}>{trText(lang, 'staffMarketTitle')}</Text>
                {g.coachMarket.map((c) => (
                  <Pressable key={c.id} onPress={() => setCoachModal(c)} style={s.prow}>
                    <View style={{ flex: 1 }}>
                      <Text style={s.text}>{c.name} <Text style={{ color: C.accent }}>{starStr(c.stars)}</Text></Text>
                      <Text style={s.dim}>{tCoachRole(lang, c.role)} • {fmt(c.fee)} • {fmtWage(c.wage, lang)}/{wkU}</Text>
                    </View>
                    <Text style={[s.dim, { color: C.accent, fontWeight: '700', fontSize: 13 }]}>{lang === 'tr' ? 'İncele ›' : 'View ›'}</Text>
                  </Pressable>
                ))}
              </>
            )}

            {/* 8. ALTYAPI SEKMESİ */}
            {tab === 'altyapi' && (
              <>
                <View style={[s.card, { marginHorizontal: 0, marginBottom: 12 }]}>
                  <Text style={s.title}>{trText(lang, 'acadTitle')} {g.academy.level}/5</Text>
                  <Text style={[s.dim, { marginTop: 4 }]}>
                    {trText(lang, 'acadCapRule', { used: g.academy.youth.length + pendingAge20List.length, cap: ACADEMY_CAPACITY })}
                  </Text>
                  <Text style={[s.dim, { marginTop: 3, fontSize: 11 }]}>{trText(lang, 'acadTierRule')}</Text>
                  <Text style={[s.dim, { marginTop: 3, fontSize: 11, color: C.accent }]}>{trText(lang, 'acadTrainRule')}</Text>
                  <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
                    {g.academy.level < 5 && (
                      <View style={{ flex: 1 }}>
                        <Btn label={`${trText(lang, 'acadUpgradeBtn')} (${fmt(upgradeCost)})`} onPress={upgradeAcademy} disabled={me.budget < upgradeCost} />
                      </View>
                    )}
                    <View style={{ flex: 1 }}>
                      <Btn ghost label={trText(lang, 'acadScoutBtn')} onPress={scoutYouth} disabled={me.budget < 1.5} />
                    </View>
                  </View>
                </View>

                {pendingAge20List.length > 0 && (
                  <View style={{ marginBottom: 14 }}>
                    <Text style={[s.title, { fontSize: 16, marginBottom: 8, color: C.warn }]}>
                      {trText(lang, 'acadAge20Title')} ({pendingAge20List.length})
                    </Text>
                    {pendingAge20List.map((p20) => (
                      <View key={p20.id} style={[s.card, { marginHorizontal: 0, marginBottom: 10, borderColor: C.warn }]}>
                        <Text style={[s.title, { fontSize: 16 }]}>
                          <Text style={{ color: C.accent }}>{tPos(lang, p20.pos)}</Text> {p20.name}{' '}
                          <Text style={s.dim}>({p20.age}/20 • OVR {p20.rating} • {trText(lang, 'acadPotLabel')} {p20.pot ?? p20.rating})</Text>
                        </Text>
                        <Text style={[s.dim, { marginTop: 3 }]}>
                          {tPosName(lang, p20.pos)} • {p20.height || 180}cm/{p20.weight || 75}kg • {tFoot(lang, p20.foot)} • {trText(lang, 'acadValueWage', { val: fmt(p20.val), wage: fmtWage(p20.wage, lang), wk: wkU })}
                        </Text>
                        <Text style={[s.dim, { marginTop: 4 }]}>{trText(lang, 'acadAge20Sub')}</Text>
                        <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                          <Pressable onPress={() => promoteAge20ToFirstTeam(p20)} style={[s.mini, { flex: 1.3, alignItems: 'center', paddingVertical: 8, backgroundColor: C.good }]}>
                            <Text style={s.miniText}>{trText(lang, 'acadAge20Promote')}</Text>
                          </Pressable>
                          <Pressable onPress={() => releaseAge20ToFree(p20)} style={[s.miniGhost, { flex: 1, alignItems: 'center', paddingVertical: 8, borderColor: C.warn }]}>
                            <Text style={{ color: C.warn, fontWeight: '700', fontSize: 13 }}>{trText(lang, 'acadAge20Release')}</Text>
                          </Pressable>
                        </View>
                      </View>
                    ))}
                  </View>
                )}

                {g.academy.youth.map((y) => {
                  const trained = g.academy.trainedWeek === g.week;
                  const arch = getPlayerArchetype(y, lang);
                  return (
                    <View key={y.id} style={[s.card, { marginHorizontal: 0, marginBottom: 10 }]}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <View style={{ flex: 1 }}>
                          <Text style={s.text}>
                            <Text style={{ color: C.accent, fontWeight: '700' }}>{tPos(lang, y.pos)}{y.pos2 ? `/${tPos(lang, y.pos2)}` : ''}</Text> {y.name}
                          </Text>
                          <Text style={s.dim}>
                            {tPosName(lang, y.pos)} • {y.age}/20 • {y.height || 180}cm/{y.weight || 75}kg • {tFoot(lang, y.foot)} • <Text style={{ color: ARCHETYPE_TONE_COLOR[arch.tone] }}>{arch.label}</Text>
                          </Text>
                          <Text style={s.dim}>
                            OVR {y.rating} • {trText(lang, 'acadDevLabel')} %{Math.round(y.devProgress ?? 0)} • <Text style={{ color: C.good, fontWeight: '700' }}>{trText(lang, 'acadPotLabel')} {y.pot}</Text>
                          </Text>
                          <Text style={[s.dim, { fontSize: 11, marginTop: 2 }]}>
                            {trText(lang, 'acadValueWage', { val: fmt(y.val), wage: fmtWage(y.wage, lang), wk: wkU })}
                          </Text>
                        </View>
                        <Pressable onPress={() => releaseYouth(y)} style={{ padding: 4 }}>
                          <Text style={[s.dim, { color: C.warn }]}>{trText(lang, 'acadReleaseBtn')}</Text>
                        </Pressable>
                      </View>
                      <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                        <Pressable onPress={() => trainYouth(y)} style={[s.miniGhost, { flex: 1, alignItems: 'center', paddingVertical: 8 }, trained && { opacity: 0.4 }]}>
                          <Text style={s.text}>{trained ? trText(lang, 'acadTrainedDone') : trText(lang, 'acadTrainBtn')}</Text>
                        </Pressable>
                        <Pressable onPress={() => promoteYouth(y)} style={[s.mini, { flex: 1, alignItems: 'center', paddingVertical: 8, backgroundColor: C.good }]}>
                          <Text style={s.miniText}>{trText(lang, 'acadPromoteBtn')}</Text>
                        </Pressable>
                      </View>
                    </View>
                  );
                })}
              </>
            )}

            {/* 9. TRANSFER MERKEZİ */}
            {tab === 'transfer' && (
              <>
                <View style={[s.card, { marginHorizontal: 0, marginBottom: 10, borderColor: tw.open ? C.good : C.warn }]}>
                  <Text style={[s.text, { fontWeight: '800', color: tw.open ? C.good : C.warn }]}>{tw.label}</Text>
                  <Text style={[s.dim, { marginTop: 3 }]}>{tw.detail}</Text>
                </View>
                {!!msg && <Text style={[s.dim, { color: C.accent, marginBottom: 10 }]}>{msg}</Text>}

                <View ref={searchBoxRef} style={[s.card, { marginHorizontal: 0, marginBottom: 12 }]}>
                  <View style={s.searchBox}>
                    <TextInput value={searchQuery} onChangeText={(txt) => { setSearchQuery(txt); setAllVisibleLimit(50); }} onFocus={focusSearchInput} placeholder="..." placeholderTextColor={C.dim} style={s.searchInput} autoCapitalize="none" autoCorrect={false} />
                    {hasActiveScoutFilter && <Pressable onPress={resetScoutFilters}><Text style={{ color: C.warn, fontWeight: '700' }}>X</Text></Pressable>}
                  </View>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
                    <View style={s.chipWrap}>
                      {(['ALL', ...POS] as (Pos | 'ALL')[]).map((p) => (
                        <Chip key={p} label={p === 'ALL' ? trText(lang, 'trAll') : tPos(lang, p)} on={mpos === p} onPress={() => setMpos(p)} />
                      ))}
                    </View>
                  </ScrollView>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <View style={s.chipWrap}>
                      {(['ALL', 'Sağ', 'Sol', 'Çift'] as (Foot | 'ALL')[]).map((ft) => (
                        <Chip key={ft} label={ft === 'ALL' ? trText(lang, 'trFootAll') : tFoot(lang, ft)} on={footFilter === ft} onPress={() => setFootFilter(ft)} />
                      ))}
                    </View>
                  </ScrollView>
                </View>

                {globalTeams.map((tm) => (
                  <Pressable key={tm.id} onPress={() => setInspectTeamId(tm.id)} style={[s.card, { marginHorizontal: 0, marginBottom: 8, flexDirection: 'row', alignItems: 'center', gap: 10 }]}>
                    <TeamShield teamName={tm.name} size={46} />
                    <Text style={[s.title, { flex: 1 }]} numberOfLines={1}>{tm.name}</Text>
                    <Text style={{ color: C.accent, fontWeight: '700' }}>OVR {teamPower(tm).toFixed(0)}</Text>
                  </Pressable>
                ))}

                {activeOffers.length > 0 ? (
                  <Text style={[s.title, { marginBottom: 6, color: C.accent }]}>📩 Gelen Teklifler ({activeOffers.length})</Text>
                ) : null}
                {activeOffers.map((o) => {
                  const p = me.players.find((x) => x.id === o.playerId)!;
                  const isLoan = o.intent === 'loan';
                  const diffPct = p.val > 0 ? Math.round((o.amount / p.val - 1) * 100) : 0;
                  const weeksLeft = Math.max(0, o.expiresWeek - g.week);
                  return (
                    <View key={o.id} style={[s.card, { marginHorizontal: 0, marginBottom: 10, borderColor: o.finalWarning ? C.warn : C.accent }]}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                        <TeamShield teamName={o.club} size={52} />
                        <View style={{ flex: 1 }}>
                          <Text style={s.title} numberOfLines={1}>{o.club}</Text>
                          <Text style={[s.dim, { fontSize: 12 }]}>{isLoan ? '🔁 Kiralık teklifi' : '💰 Satın alma teklifi'} • {weeksLeft} hafta geçerli</Text>
                        </View>
                        <View style={{ alignItems: 'flex-end' }}>
                          <Text style={{ color: C.good, fontWeight: '800', fontSize: 16 }}>{fmt(o.amount)}</Text>
                          {!isLoan ? <Text style={{ color: diffPct >= 0 ? C.good : C.warn, fontSize: 11, fontWeight: '700' }}>{diffPct >= 0 ? '+' : ''}{diffPct}% değere göre</Text> : null}
                        </View>
                      </View>
                      <View style={{ height: 1, backgroundColor: C.line, marginVertical: 8 }} />
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <View style={{ paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, backgroundColor: C.bg }}>
                          <Text style={{ color: C.accent, fontWeight: '800' }}>{p.rating}</Text>
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={s.text} numberOfLines={1}>{p.name}</Text>
                          <Text style={[s.dim, { fontSize: 11 }]}>{p.pos} • {p.age} yaş • Değer {fmt(p.val)} • Maaş {fmt(p.wage)} • Sözleşme {p.contract} yıl</Text>
                        </View>
                      </View>
                      <Text style={[s.dim, { fontSize: 11, marginTop: 6 }]}>
                        {isLoan && o.buyOptionFee ? `Satın alma opsiyonu: ${fmt(o.buyOptionFee)} • ` : ''}Pazarlık turu: {o.round}/2{o.finalWarning ? ' • ⚠️ Son teklif' : ''} • Maç: {p.apps} • Gol: {p.goals} • Asist: {p.assists}
                      </Text>
                      <View style={{ flexDirection: 'row', gap: 6, marginTop: 8 }}>
                        <Pressable onPress={() => acceptOffer(o)} style={[s.mini, { flex: 1, alignItems: 'center', backgroundColor: C.good }]}><Text style={s.miniText}>✓ Kabul</Text></Pressable>
                        <Pressable onPress={() => negotiateOffer(o)} style={[s.mini, { flex: 1, alignItems: 'center' }]}><Text style={s.miniText}>+15%</Text></Pressable>
                        <Pressable onPress={() => rejectOffer(o)} style={[s.miniGhost, { flex: 1, alignItems: 'center', borderColor: C.warn }]}><Text style={{ color: C.warn }}>✕ Reddet</Text></Pressable>
                      </View>
                    </View>
                  );
                })}

                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
                  <View style={s.chipWrap}>
                    <Chip label={`${trText(lang, 'trAll')} (${filteredAllPlayers.length})`} on={marketMode === 'all'} onPress={() => setMarketMode('all')} />
                    <Chip label={`${trText(lang, 'trSale')} (${filteredSaleList.length})`} on={marketMode === 'sale'} onPress={() => setMarketMode('sale')} />
                    <Chip label={`${trText(lang, 'trLoan')} (${filteredLoanList.length})`} on={marketMode === 'loan'} onPress={() => setMarketMode('loan')} />
                    <Chip label={`${trText(lang, 'trFree')} (${filteredFreeAgents.length})`} on={marketMode === 'free'} onPress={() => setMarketMode('free')} />
                  </View>
                </ScrollView>
                <Btn ghost label={trText(lang, 'trScoutBtn')} onPress={scout} />

                {marketMode === 'all' && (
                  <>
                    {filteredAllPlayers.slice(0, allVisibleLimit).map((entry) => {
                      const { player: p, teamName, isMine, isFreeAgent } = entry;
                      const sourceTeam = entry.teamId ? allWorldTeamsForSearch.find((t) => t.id === entry.teamId) : undefined;
                      return (
                        <Pressable key={`${entry.teamId || 'fa'}-${p.id}`} onPress={() => { if (isMine) setDetailId(p.id); else if (sourceTeam) openFutureOfferModal(sourceTeam, p); }} style={s.prow}>
                          <View style={{ flex: 1 }}>
                            <Text style={s.text}><Text style={{ color: C.accent, fontWeight: '700' }}>{tPos(lang, p.pos)}</Text> {p.name} ({p.rating})</Text>
                            <Text style={s.dim}>{teamName} • {p.age}y • {tFoot(lang, p.foot)} • {fmt(p.val)}</Text>
                          </View>
                          {isFreeAgent && <Pressable onPress={() => signFreeAgent(p)} style={[s.mini, { backgroundColor: C.good }]}><Text style={s.miniText}>+</Text></Pressable>}
                        </Pressable>
                      );
                    })}
                    {filteredAllPlayers.length > allVisibleLimit && (
                      <Btn
                        ghost
                        label={lang === 'tr' ? `Daha Fazla Göster (${filteredAllPlayers.length - allVisibleLimit} kaldı)` : `Show More (${filteredAllPlayers.length - allVisibleLimit} left)`}
                        onPress={() => setAllVisibleLimit((v) => v + 50)}
                      />
                    )}
                  </>
                )}

                {marketMode === 'sale' && filteredSaleList.map((item) => (
                  <View key={item.player.id} style={s.prow}>
                    <View style={{ flex: 1 }}>
                      <Text style={s.text}><Text style={{ color: C.accent, fontWeight: '700' }}>{tPos(lang, item.player.pos)}</Text> {item.player.name} ({item.player.rating})</Text>
                      <Text style={s.dim}>{item.clubName} • {item.player.age}y • {tFoot(lang, item.player.foot)}</Text>
                    </View>
                    <Pressable onPress={() => buyListedPlayer(item)} style={[s.mini, (!tw.open || me.budget < item.fee) && { opacity: 0.35 }]}>
                      <Text style={s.miniText}>{item.fee.toFixed(1)}</Text>
                    </Pressable>
                  </View>
                ))}

                {marketMode === 'loan' && filteredLoanList.map((item) => (
                  <View key={item.player.id} style={s.prow}>
                    <View style={{ flex: 1 }}>
                      <Text style={s.text}><Text style={{ color: C.accent, fontWeight: '700' }}>{tPos(lang, item.player.pos)}</Text> {item.player.name} ({item.player.rating})</Text>
                      <Text style={s.dim}>{item.clubName} • {item.loanWeeks ?? 16}{wkU}</Text>
                    </View>
                    <Pressable onPress={() => loanListedPlayer(item)} style={[s.mini, { backgroundColor: C.sec }, (!tw.open || me.budget < item.fee) && { opacity: 0.35 }]}>
                      <Text style={s.miniText}>{item.fee.toFixed(1)}</Text>
                    </Pressable>
                  </View>
                ))}

                {marketMode === 'free' && filteredFreeAgents.map((p) => (
                  <View key={p.id} style={s.prow}>
                    <View style={{ flex: 1 }}>
                      <Text style={s.text}><Text style={{ color: C.accent, fontWeight: '700' }}>{tPos(lang, p.pos)}</Text> {p.name} ({p.rating})</Text>
                      <Text style={s.dim}>{p.age}y • {tFoot(lang, p.foot)} • {fmtWage(p.wage, lang)}/{wkU}</Text>
                    </View>
                    <Pressable onPress={() => signFreeAgent(p)} style={[s.mini, { backgroundColor: C.good }]}><Text style={s.miniText}>+</Text></Pressable>
                  </View>
                ))}
              </>
            )}

            {/* 10. FİKSTÜR */}
            {tab === 'fikstur' && unifiedFixtures.map((item) => {
              const m = item.match;
              const isHome = m.home === me.id;
              const homeName = nameOf(m.home);
              const awayName = nameOf(m.away);
              const played = m.hg !== undefined && m.ag !== undefined;
              const pen = m.penH !== undefined && m.penA !== undefined ? ` (${m.penH}-${m.penA}P)` : '';
              const isCurrent = m.week === g.week && !played;

              const myGoals = isHome ? m.hg : m.ag;
              const oppGoals = isHome ? m.ag : m.hg;
              const scoreColor = !played
                ? C.dim
                : (myGoals ?? 0) > (oppGoals ?? 0)
                  ? C.good
                  : (myGoals ?? 0) < (oppGoals ?? 0)
                    ? C.warn
                    : C.accent;

              return (
                <View
                  key={item.key}
                  style={[
                    s.card,
                    {
                      marginHorizontal: 0,
                      marginBottom: 8,
                      paddingVertical: 10,
                      paddingHorizontal: 12,
                      borderLeftWidth: 4,
                      borderLeftColor: item.compColor,
                    },
                    isCurrent && { borderColor: C.good, backgroundColor: C.currentBg },
                  ]}
                >
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <Text style={{ color: item.compColor, fontSize: 11, fontWeight: '800' }} numberOfLines={1}>
                      {item.compLabel}
                    </Text>
                    <Text style={[s.dim, { fontSize: 11, fontWeight: '700' }]}>
                      {trText(lang, 'fixWeekShort')}{m.week + 1} • {isHome ? trText(lang, 'fixHome') : trText(lang, 'fixAway')}
                    </Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Pressable onPress={() => setInspectTeamId(m.home)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <TeamShield teamName={homeName} size={38} leagueId={league.id} />
                      <Text
                        style={[s.text, { flex: 1, fontSize: 13, fontWeight: isHome ? '800' : '500' }]}
                        numberOfLines={1}
                      >
                        {homeName}
                      </Text>
                    </Pressable>
                    <Pressable
                      disabled={!played}
                      onPress={() => { const k = `${m.week}-${m.home}-${m.away}-${item.compLabel}`; setOpenFixKeys(o => ({ ...o, [k]: !o[k] })); }}
                      style={{ minWidth: 52, alignItems: 'center', paddingHorizontal: 6, paddingVertical: 3, borderRadius: 6, backgroundColor: C.bg, borderWidth: played ? 1 : 0, borderColor: C.line }}
                    >
                      <Text style={{ color: scoreColor, fontWeight: '800', fontSize: 13 }}>
                        {played ? `${m.hg}-${m.ag}${pen}` : 'vs'}
                      </Text>
                      {played ? <Text style={{ color: C.dim, fontSize: 8 }}>{openFixKeys[`${m.week}-${m.home}-${m.away}-${item.compLabel}`] ? '▲' : '▼'}</Text> : null}
                    </Pressable>
                    <Pressable onPress={() => setInspectTeamId(m.away)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 6 }}>
                      <Text
                        style={[s.text, { flex: 1, fontSize: 13, textAlign: 'right', fontWeight: !isHome ? '800' : '500' }]}
                        numberOfLines={1}
                      >
                        {awayName}
                      </Text>
                      <TeamShield teamName={awayName} size={38} leagueId={league.id} />
                    </Pressable>
                  </View>
                  {played && openFixKeys[`${m.week}-${m.home}-${m.away}-${item.compLabel}`] ? <FixtureEvents events={m.events} /> : null}
                </View>
              );
            })}

            {/* 11. VERİ BANKASI */}
            {tab === 'veribankasi' && (
              <DataBankView
                g={g}
                me={me}
                myLeague={league}
                myTable={table}
                lang={lang}
                onSelectTeam={(teamId) => setInspectTeamId(teamId)}
              />
            )}

            {/* 12. KARİYER */}
            {tab === 'kariyer' && (
              <>
                <View style={[s.card, { marginHorizontal: 0, marginBottom: 14 }]}>
                  <Text style={[s.dim, { color: C.accent, fontWeight: '800' }]}>
                    {tManagerTitle(lang, g.profile.rep).toUpperCase()}
                  </Text>
                  {(careerIdentity.firstName || careerIdentity.lastName) ? (
                    <Text style={[s.title, { fontSize: 16, marginTop: 4 }]}>
                      {(COUNTRY_FLAGS[careerIdentity.nationality] || '🏳️')} {careerIdentity.firstName} {careerIdentity.lastName} • {careerIdentity.age} • {tCountryName(lang, careerIdentity.nationality)}
                    </Text>
                  ) : null}
                  <Text style={{ color: '#FACC15', fontSize: 16, fontWeight: '800', marginTop: 4 }}>
                    {trText(lang, 'careerStarLevel')}: {starStr(mgrStars)} ({mgrStars.toFixed(1)}/5.0)
                  </Text>
                  <Text style={[s.dim, { marginTop: 4 }]}>
                    {Math.round(g.profile.rep)}/100 • %{winRate} • {g.profile.gf}:{g.profile.ga}
                  </Text>
                  <View style={s.statGrid}>
                    <View style={s.statBox}><Text style={s.statVal}>{g.profile.played}</Text><Text style={s.dim}>{trText(lang, 'statApps')}</Text></View>
                    <View style={s.statBox}><Text style={[s.statVal, { color: C.good }]}>{g.profile.w}</Text><Text style={s.dim}>W</Text></View>
                    <View style={s.statBox}><Text style={[s.statVal, { color: C.accent }]}>{g.profile.d}</Text><Text style={s.dim}>D</Text></View>
                    <View style={s.statBox}><Text style={[s.statVal, { color: C.warn }]}>{g.profile.l}</Text><Text style={s.dim}>L</Text></View>
                  </View>
                </View>

                <Text style={[s.title, { fontSize: 16, marginBottom: 8 }]}>
                  🏆 {trText(lang, 'careerMuseum')} ({g.profile.trophies.length})
                </Text>
                {g.profile.trophies.length === 0 ? (
                  <View style={[s.card, { marginHorizontal: 0, marginBottom: 14 }]}>
                    <Text style={s.dim}>{trText(lang, 'careerMuseumEmpty')}</Text>
                  </View>
                ) : (
                  g.profile.trophies.map((tr, i) => (
                    <View key={i} style={[s.card, { marginHorizontal: 0, marginBottom: 8, borderLeftWidth: 4, borderLeftColor: trophyColor(tr.kind) }]}>
                      <Text style={[s.text, { fontWeight: '800', color: trophyColor(tr.kind) }]}>🏆 {tr.title}</Text>
                      <Text style={s.dim}>S{tr.season} • {tr.club}</Text>
                    </View>
                  ))
                )}

                <Text style={[s.title, { fontSize: 16, marginTop: 6, marginBottom: 8 }]}>
                  💼 {trText(lang, 'careerOffers')} ({g.jobOffers.length})
                </Text>
                {g.jobOffers.length === 0 ? (
                  <View style={[s.card, { marginHorizontal: 0, marginBottom: 12 }]}>
                    <Text style={s.dim}>{trText(lang, 'careerOffersEmpty')}</Text>
                  </View>
                ) : (
                  g.jobOffers.map((job) => (
                    <View key={job.id} style={[s.card, { marginHorizontal: 0, marginBottom: 10, borderColor: C.good }]}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                        <TeamShield teamName={job.teamName} size={40} leagueId={job.leagueId} />
                        <View style={{ flex: 1 }}>
                          <Text style={[s.dim, { color: C.good, fontWeight: '700' }]}>{job.leagueName} • {job.country}</Text>
                          <Text style={s.title}>{job.teamName}</Text>
                          <Text style={s.dim}>
                            {fmt(job.budget)} • {job.cupNote}
                          </Text>
                          <StarRating value={teamStarRating(job.rating)} size={12} />
                          {!!job.reasonTag && <Text style={[s.dim, { color: C.accent, fontSize: 11, marginTop: 2 }]}>{job.reasonTag}</Text>}
                        </View>
                      </View>
                      <Btn label={`${trText(lang, 'careerAcceptJob')} • ${job.teamName}`} color={C.good} onPress={() => acceptJobOffer(job)} />
                    </View>
                  ))
                )}
              </>
            )}

            {/* 13. HABER */}
            {tab === 'haber' && (
              <>
                {g.history.map((h, i) => <Text key={`h-${i}`} style={[s.text, { marginBottom: 4 }]}>{h}</Text>)}
                {g.news.map((n, i) => <Text key={`n-${i}`} style={[s.dim, { marginBottom: 6 }]}>{n}</Text>)}
              </>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle={CURRENT_THEME === 'light' ? 'dark-content' : 'light-content'} />
      <Home />
    </SafeAreaProvider>
  );
}

const makeStyles = () => StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  h1: { color: C.text, fontSize: 22, fontWeight: '700', padding: 16 },
  hero: { backgroundColor: C.card, borderRadius: 16, padding: 18, marginHorizontal: 16, marginTop: 16, borderWidth: 1, borderColor: C.line },
  heroTitle: { color: C.text, fontSize: 22, fontWeight: '800', marginBottom: 6 },
  slotPill: { backgroundColor: C.line, color: C.accent, fontSize: 11, fontWeight: '800', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6, overflow: 'hidden' },
  header: { flexDirection: 'row', alignItems: 'flex-start', padding: 16, gap: 12 },
  card: { backgroundColor: C.card, borderRadius: 12, padding: 14, marginHorizontal: 16, borderWidth: 1, borderColor: C.line },
  title: { color: C.text, fontSize: 18, fontWeight: '700' },
  text: { color: C.text, fontSize: 15 },
  dim: { color: C.dim, fontSize: 13 },
  btn: { backgroundColor: C.accent, borderRadius: 10, paddingVertical: 12, alignItems: 'center', marginTop: 10 },
  btnGhost: { backgroundColor: 'transparent', borderWidth: 1, borderColor: C.line },
  btnText: { color: '#0B1120', fontWeight: '700', fontSize: 15 },
  bar: { height: 6, backgroundColor: C.line, borderRadius: 3, marginTop: 8, overflow: 'hidden' },
  barFill: { height: 6, borderRadius: 3 },
  statGrid: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, marginTop: 6 },
  statBox: { flex: 1, backgroundColor: C.bg, borderRadius: 10, paddingVertical: 10, alignItems: 'center', borderWidth: 1, borderColor: C.line },
  statVal: { color: C.text, fontSize: 18, fontWeight: '800' },
  tabWrap: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, marginTop: 16, marginBottom: 12 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, borderColor: C.line, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 7 },
  chipOn: { backgroundColor: C.accent, borderColor: C.accent },
  chipText: { color: C.text, fontSize: 13 },
  chipTextOn: { color: '#0B1120', fontWeight: '700' },
  searchBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.bg, borderWidth: 1, borderColor: C.line, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 6, marginBottom: 10 },
  searchInput: { flex: 1, color: C.text, fontSize: 14, paddingVertical: 4 },
  searchInputBox: { backgroundColor: C.bg, color: C.text, borderWidth: 1, borderColor: C.line, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, paddingHorizontal: 6, borderRadius: 8 },
  prow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, paddingHorizontal: 6, gap: 8, borderBottomWidth: 1, borderBottomColor: C.line },
  mini: { backgroundColor: C.accent, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
  miniGhost: { borderWidth: 1, borderColor: C.line, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
  miniText: { color: '#0B1120', fontWeight: '700', fontSize: 13 },
  cellN: { width: 28, fontSize: 14 },
  cellName: { flex: 1, fontSize: 14 },
  cell: { width: 36, textAlign: 'right', fontSize: 14 },
  pitch: { backgroundColor: C.pitch, borderRadius: 12, borderWidth: 1, borderColor: C.line, paddingVertical: 12, paddingHorizontal: 6, gap: 10, marginBottom: 4 },
  pitchRow: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center' },
  dot: { alignItems: 'center', maxWidth: 66 },
  dotRating: { backgroundColor: C.accent, color: '#0B1120', fontWeight: '800', fontSize: 12, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 10, overflow: 'hidden' },
  dotPos: { color: C.dim, fontSize: 9, fontWeight: '700', marginTop: 2 },
  dotName: { color: C.text, fontSize: 11, fontWeight: '600' },
  legendWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 10, paddingHorizontal: 4 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.72)', justifyContent: 'center', padding: 18 },
  modalCard: { backgroundColor: C.card, borderRadius: 16, padding: 18, borderWidth: 1, borderColor: C.line },
  ratingBadge: { backgroundColor: C.accent, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6, alignItems: 'center' },
  ratingBadgeVal: { color: '#0B1120', fontSize: 22, fontWeight: '800' },
  ratingBadgeLbl: { color: '#0B1120', fontSize: 10, fontWeight: '700' },
});
const s = makeStyles();

function FixtureEventIcon({ e }: { e: MatchEvent }) {
  const card = (bg: string, extra?: object) => (
    <View style={[{ width: 9, height: 13, borderRadius: 2, backgroundColor: bg }, extra]} />
  );
  if (e.kind === 'goal' && e.detail === 'own_goal') {
    return <View style={{ width: 13, height: 13, borderRadius: 7, backgroundColor: '#DC2626', borderWidth: 1, borderColor: '#FCA5A5' }} />;
  }
  if (e.kind === 'goal') {
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text style={{ fontSize: 12 }}>⚽</Text>
        {e.detail === 'penalty' ? (
          <View style={{ marginLeft: 2, paddingHorizontal: 3, borderRadius: 3, backgroundColor: '#FACC15' }}>
            <Text style={{ fontSize: 8, fontWeight: '900', color: '#111827' }}>P</Text>
          </View>
        ) : null}
      </View>
    );
  }
  if (e.kind === 'yellow') return card('#FACC15');
  if (e.detail === 'second_yellow') {
    return (
      <View style={{ width: 15, height: 13 }}>
        <View style={{ position: 'absolute', left: 0, top: 0 }}>{card('#FACC15')}</View>
        <View style={{ position: 'absolute', left: 6, top: 0 }}>{card('#DC2626', { borderWidth: 1, borderColor: '#0000' })}</View>
      </View>
    );
  }
  return card('#DC2626');
}

function FixtureEvents({ events }: { events?: MatchEvent[] }) {
  const list = (events || []).filter((e) => e.kind === 'goal' || e.kind === 'yellow' || e.kind === 'red').sort((a, b) => a.minute - b.minute);
  if (!list.length) return null;
  return (
    <View style={{ marginTop: 8, paddingTop: 6, borderTopWidth: 1, borderTopColor: C.line }}>
      {list.map((e, i) => {
        const isOg = e.kind === 'goal' && e.detail === 'own_goal';
        const label = `${e.player}${isOg ? ' (K.K)' : ''}`;
        const content = (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, flex: 1, justifyContent: e.team === 'home' ? 'flex-end' : 'flex-start' }}>
            {e.team === 'home' ? <Text style={[s.dim, { fontSize: 11, textAlign: 'right', flexShrink: 1 }]} numberOfLines={1}>{label}</Text> : null}
            <FixtureEventIcon e={e} />
            {e.team === 'away' ? <Text style={[s.dim, { fontSize: 11, flexShrink: 1 }]} numberOfLines={1}>{label}</Text> : null}
          </View>
        );
        return (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'center', marginVertical: 2 }}>
            {e.team === 'home' ? content : <View style={{ flex: 1 }} />}
            <Text style={{ width: 34, textAlign: 'center', color: C.accent, fontSize: 10, fontWeight: '800' }}>{e.minute}'</Text>
            {e.team === 'away' ? content : <View style={{ flex: 1 }} />}
          </View>
        );
      })}
    </View>
  );
}
