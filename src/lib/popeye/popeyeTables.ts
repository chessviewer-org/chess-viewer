const words = (text: string): readonly string[] => text.trim().split(/\s+/);

export const POPEYE_COMMANDS = [
  'remark',
  'sstipulation',
  'author',
  'origin',
  'pieces',
  'condition',
  'option',
  'stipulation',
  'protocol',
  '\n',
  'title',
  'LaTeX',
  'LaTeXPieces',
  'award',
  'InitialGameArray',
  'Forsyth'
] as const;
export const POPEYE_BEGIN = ['beginproblem'] as const;
export const POPEYE_PROBLEM_END = ['endproblem', 'nextproblem'] as const;
export const POPEYE_TWIN_END = ['twin', 'zeroposition'] as const;
export const POPEYE_COLOURS = [
  'White',
  'Black',
  'Neutral',
  'TotalInvisible'
] as const;
export const POPEYE_TWINNINGS = [
  'move',
  'exchange',
  'stipulation',
  'sstipulation',
  'add',
  'remove',
  'continued',
  'rotate',
  'condition',
  'PolishType',
  'mirror',
  'shift',
  'substitute'
] as const;
export const POPEYE_CONDITION_TABLE = words(`
  Circe MirrorCirce Madrasi Volage Hypervolage BichromChess MonochromChess
  GridChess KoeKo BlackEdgeMover WhiteEdgeMover Leofamily ChineseChess
  Patrouille PWC NoCapture ImmunChess MirrorImmunChess ContactGridChess
  Imitator CavalierMajeur HaanerChess ChameleonCirce CouscousCirce
  EquipollentsCirce FileCirce BlackMaximummer BlackMinimummer WhiteMaximummer
  WhiteMinimummer MagicSquares Sentinelles Tibet DoubleTibet DiagramCirce Hole
  BlackMustCapture WhiteMustCapture ReflectiveKings TransmutedKings
  BlackFollowMyLeader WhiteFollowMyLeader DuellistChess ParrainCirce NoIProm
  SymmetryCirce VogtlaenderChess EinsteinChess Bicolores NewKoeko CirceClone
  AntiCirce MirrorFileCirce AntipodeanCirce MirrorCirceClone MirrorAntiCirce
  DiagramAntiCirce FileAntiCirce SymmetryAntiCirce MirrorFileAntiCirce
  AntipodeanAntiCirce EquipollentsAntiCirce FileImmunChess DiagramImmunChess
  MirrorFileImmunChess SymmetryImmunChess AntipodeanImmunChess
  EquipollentsImmunChess ReversalEinsteinChess SuperCirce RelegationChess
  NorskSjakk TraitorChess AndernachChess WhiteForcedSquare
  WhiteConsequentForcedSquare BlackForcedSquare BlackConsequentForcedSquare
  ChameleonChess FunctionaryChess GlasgowChess AntiAndernachChess
  FrischAufCirce VerticalMirrorCirce Isardam ChecklessChess DiametralCirce
  PromOnly RankCirce ExclusiveChess MarsCirce MarsMirrorCirce PhantomChess
  WhiteReflectiveKing BlackReflectiveKing WhiteTransmutedKing
  BlackTransmutedKing AntiEinsteinChess MirrorCouscousCirce BlackRoyalSquare
  WhiteRoyalSquare BrunnerChess PlusChess CirceAssassin PatienceChess
  RepublicanChess ExtinctionChess CentralChess ActuatedRevolvingBoard
  MessignyChess Woozles BiWoozles Heffalumps BiHeffalumps WhitePromSquares
  BlackPromSquares NoWhitePromotion NoBlackPromotion EiffelChess
  BlackUltraSchachZwang WhiteUltraSchachZwang ActuatedRevolvingCentre
  ShieldedKings CURRENTLYUNUSED LineChameleonChess NoWhiteCapture
  NoBlackCapture AprilChess AlphabeticChess CirceTurncoats CirceDoubleAgents
  AMU SingleBox MAFF OWU WhiteOscillatingKings BlackOscillatingKings AntiKings
  AntiMarsCirce AntiMarsMirrorCirce AntiMarsAntipodeanCirce
  WhiteSuperTransmutingKing BlackSuperTransmutingKing AntiSuperCirce
  UltraPatrol SwappingKings RoyalDynasty SAT StrictSAT Take&MakeChess
  BlackSynchronMover WhiteSynchronMover BlackAntiSynchronMover
  WhiteAntiSynchronMover Masand BGL BlackChecks AnnanChess NormalPawn Lortap
  VaultingKings WhiteVaultingKing BlackVaultingKing ProteanChess GenevaChess
  ChameleonPursuit AntiKoeko CastlingChess LosingChess Disparate GhostChess
  HauntedChess ProvocationChess CageCirce Dummy Football ContraParrain
  KobulKings ExchangeCastling WhiteAlphabeticChess BlackAlphabeticChess
  CirceTake&Make SuperGuards Wormholes MarineChess UltramarineChess BackHome
  FaceToFace BackToBack CheekToCheek ChameleonSequence AntiCloneCirce
  SnekChess SnekCircleChess LastCapture ArgentinianChess LostPieces
  PartialParalysis VerticalSymmetryCirce HorizontalSymmetryCirce
  VerticalSymmetryAntiCirce HorizontalSymmetryAntiCirce ImmuneVerticalSymmetry
  ImmuneHorizontalSymmetry LeseMajeste Rokagogo Breton Make&TakeChess
  PointReflection NannaChess MasandGeneralised Bolero BoleroInverse Influencer
  RoleExchange BlackMaxDister BlackMinDister WhiteMaxDister WhiteMinDister
  SeriesCapture DarkSide Leffie Pepo CASTChess Bicaptures FuddledMen
  TransmissionMenace PowerTransfer MultiCaptures AntiGuards FrankfurtChess
  Anda AndaInverse HalfInChess AllInChess MainlyInChess AliceChess Immobilio
  PADChess DangerCirce #C
`);
export const POPEYE_EXTRA_CONDITIONS = [
  'Maximummer',
  'UltraSchachZwang'
] as const;
export const POPEYE_OPTION_TABLE = [
  'Defence',
  'SetPlay',
  'WhiteToPlay',
  'Variations',
  'MoveNumbers',
  'StartMoveNumber',
  'NoWk',
  'Duplex',
  'NoBk',
  'Threat',
  'NoThreat',
  'Try',
  'MaxSolutions',
  'MaxFlightsquares',
  'Search',
  'MultiSolutions',
  'NoSymmetry',
  'NonTrivial',
  'KeepMatingPiece',
  'EnPassant',
  'NoBoard',
  'NoShortVariations',
  'HalfDuplex',
  'PostKeyPlay',
  'Intelligent',
  'MaxTime',
  'NoCastling',
  'Quodlibet',
  'StopOnShortSolutions',
  'Beep',
  'SuppressGrid',
  'WriteGrid',
  'CastlingMutuallyExclusive',
  'GoalIsEnd',
  'unpublishedoption',
  'NullMoves',
  'UpToMoveNumber',
  'TrivialTriesAvoid',
  'MatesIn1'
] as const;
