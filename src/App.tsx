/**
 * PENTADRAFT — full game UI.
 *
 * Screens: title → ban → duel (90 s) → result → leaderboard.
 *
 * Flow rules (see CONCEPT.md):
 * - Ban phase: the player bans 1 hero, then the AI bans 1 (seeded).
 * - Duel phase: 5 alternating picks, player first, 90-second timer.
 *   If the timer runs out, the remaining picks are auto-picked with
 *   the same greedy logic and the result screen says so honestly.
 * - Result: transparent score breakdowns for both sides, save to the
 *   offline leaderboard, "Play again" returns to the title screen
 *   so the next duel starts deliberately, not by accident.
 *
 * All randomness comes from one seeded RNG per duel (mulberry32), so
 * every duel is reproducible from the seed shown on the result screen.
 * The AI "thinking" delay is cosmetic only — the pick itself is
 * deterministic.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { HEROES, getHero } from './shared/heroes';
import type { Hero } from './shared/heroes';
import { banHero, createDraft, mulberry32, pickHero } from './engine/draft';
import type { DraftState } from './engine/draft';
import { chooseBan, choosePick, suggestPick } from './engine/ai';
import { scoreDraft } from './engine/scoring';
import type { ScoreBreakdown } from './engine/scoring';
import { bestScore, clearLeaderboard, loadEntries, recordResult } from './engine/leaderboard';
import type { LeaderboardEntry } from './engine/leaderboard';
import HeroArt from './components/HeroArt';
import HeroCard from './components/HeroCard';
import type { CardState } from './components/HeroCard';
import ScoreBreakdownView from './components/ScoreBreakdown';
import LeaderboardTable from './components/LeaderboardTable';

type Screen = 'title' | 'ban' | 'duel' | 'result' | 'board';
type Turn = 'me' | 'opponent';

const DUEL_SECONDS = 90;
const AI_PICK_DELAY_MS = 650;
const AI_BAN_DELAY_MS = 700;
const DUEL_START_DELAY_MS = 900;

function computeScores(d: DraftState): { my: ScoreBreakdown; ai: ScoreBreakdown } {
  const mine = d.myTeam.map(getHero);
  const opp = d.opponentTeam.map(getHero);
  return { my: scoreDraft(mine, opp), ai: scoreDraft(opp, mine) };
}

function formatTime(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

export default function App() {
  const [screen, setScreen] = useState<Screen>('title');
  const [draft, setDraft] = useState<DraftState>(() => createDraft());
  const [seed, setSeed] = useState(0);
  const [turn, setTurnState] = useState<Turn>('me');
  const [timeLeft, setTimeLeft] = useState(DUEL_SECONDS);
  const [aiThinking, setAiThinking] = useState(false);
  const [lastAiPick, setLastAiPick] = useState<string | null>(null);
  const [lastAiBan, setLastAiBan] = useState<string | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [myScore, setMyScore] = useState<ScoreBreakdown | null>(null);
  const [aiScore, setAiScore] = useState<ScoreBreakdown | null>(null);
  const [playerName, setPlayerName] = useState('Player');
  const [saved, setSaved] = useState(false);
  const [board, setBoard] = useState<LeaderboardEntry[]>(() => loadEntries());
  const [boardFrom, setBoardFrom] = useState<'title' | 'result'>('title');

  const randRef = useRef<() => number>(mulberry32(1));
  const draftRef = useRef<DraftState>(draft);
  const turnRef = useRef<Turn>('me');
  const timeoutsRef = useRef<number[]>([]);

  const later = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timeoutsRef.current.push(id);
  }, []);

  const clearPending = useCallback(() => {
    for (const id of timeoutsRef.current) window.clearTimeout(id);
    timeoutsRef.current = [];
  }, []);

  useEffect(() => clearPending, [clearPending]);

  const applyDraft = useCallback((next: DraftState) => {
    draftRef.current = next;
    setDraft(next);
  }, []);

  const setTurn = useCallback((t: Turn) => {
    turnRef.current = t;
    setTurnState(t);
  }, []);

  const finishDraft = useCallback((finalDraft: DraftState) => {
    const { my, ai } = computeScores(finalDraft);
    setMyScore(my);
    setAiScore(ai);
    setAiThinking(false);
    setScreen('result');
  }, []);

  const startDuel = useCallback(() => {
    clearPending();
    const newSeed = Date.now() % 2147483647 || 1;
    randRef.current = mulberry32(newSeed);
    applyDraft(createDraft());
    setSeed(newSeed);
    setTimeLeft(DUEL_SECONDS);
    setTurn('me');
    setAiThinking(false);
    setLastAiPick(null);
    setLastAiBan(null);
    setTimedOut(false);
    setMyScore(null);
    setAiScore(null);
    setPlayerName('Player');
    setSaved(false);
    setScreen('ban');
  }, [applyDraft, clearPending, setTurn]);

  const backToTitle = useCallback(() => {
    clearPending();
    setBoard(loadEntries());
    setScreen('title');
  }, [clearPending]);

  const openBoard = useCallback((from: 'title' | 'result') => {
    setBoard(loadEntries());
    setBoardFrom(from);
    setScreen('board');
  }, []);

  // Clearing wipes every saved score on this device, so it asks first.
  const handleClearBoard = useCallback(() => {
    if (!window.confirm('Clear the leaderboard? This removes all saved scores on this device.')) {
      return;
    }
    clearLeaderboard();
    setBoard([]);
  }, []);

  const handleBan = (heroId: string) => {
    if (screen !== 'ban' || aiThinking) return;
    const d1 = banHero(draftRef.current, heroId);
    if (!d1) return;
    applyDraft(d1);
    setAiThinking(true);
    later(() => {
      const aiBan = chooseBan(draftRef.current, 'opponent', randRef.current);
      if (aiBan) {
        const d2 = banHero(draftRef.current, aiBan);
        if (d2) {
          applyDraft(d2);
          setLastAiBan(aiBan);
        }
      }
      later(() => {
        setAiThinking(false);
        setTurn('me');
        setScreen('duel');
      }, DUEL_START_DELAY_MS);
    }, AI_BAN_DELAY_MS);
  };

  const handlePick = (heroId: string) => {
    if (screen !== 'duel' || turnRef.current !== 'me' || aiThinking) return;
    const d1 = pickHero(draftRef.current, 'me', heroId);
    if (!d1) return;
    applyDraft(d1);
    if (d1.phase === 'done') {
      finishDraft(d1);
      return;
    }
    setTurn('opponent');
    setAiThinking(true);
  };

  // AI responds after a short delay once it is the AI's turn.
  useEffect(() => {
    if (screen !== 'duel' || turn !== 'opponent' || !aiThinking) return;
    const id = window.setTimeout(() => {
      const pick = choosePick(draftRef.current, 'opponent', randRef.current);
      if (pick) {
        const d1 = pickHero(draftRef.current, 'opponent', pick);
        if (d1) {
          applyDraft(d1);
          setLastAiPick(pick);
          if (d1.phase === 'done') {
            finishDraft(d1);
            return;
          }
        }
      }
      setAiThinking(false);
      setTurn('me');
    }, AI_PICK_DELAY_MS);
    return () => window.clearTimeout(id);
  }, [screen, turn, aiThinking, applyDraft, finishDraft, setTurn]);

  // 90-second countdown during the duel.
  useEffect(() => {
    if (screen !== 'duel') return;
    const id = window.setInterval(() => {
      setTimeLeft((t) => (t <= 1 ? 0 : t - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [screen]);

  // Time out: auto-pick the rest with the same greedy logic, then score.
  useEffect(() => {
    if (screen !== 'duel' || timeLeft > 0) return;
    let d = draftRef.current;
    let t = turnRef.current;
    while (d.phase !== 'done') {
      const pick = suggestPick(d, t, randRef.current);
      if (!pick) break;
      const next = pickHero(d, t, pick);
      if (!next) break;
      d = next;
      t = t === 'me' ? 'opponent' : 'me';
    }
    applyDraft(d);
    setTimedOut(true);
    finishDraft(d);
  }, [screen, timeLeft, applyDraft, finishDraft]);

  const myTeamHeroes = draft.myTeam.map(getHero);
  const aiTeamHeroes = draft.opponentTeam.map(getHero);
  const myPreview = scoreDraft(myTeamHeroes, aiTeamHeroes);
  const aiPreview = scoreDraft(aiTeamHeroes, myTeamHeroes);

  const winner =
    myScore && aiScore
      ? myScore.total > aiScore.total
        ? 'me'
        : aiScore.total > myScore.total
          ? 'opponent'
          : 'draw'
      : null;

  const handleSave = () => {
    if (!myScore || !aiScore || saved || !winner) return;
    const name = playerName.trim() || 'Player';
    const entries = recordResult({
      name,
      score: myScore.total,
      result: winner === 'me' ? 'WIN' : winner === 'opponent' ? 'LOSS' : 'DRAW',
      myScore: myScore.total,
      aiScore: aiScore.total,
      date: new Date().toISOString(),
      seed,
    });
    setBoard(entries);
    setSaved(true);
  };

  const cardState = (heroId: string): CardState => {
    if (draft.myTeam.includes(heroId)) return 'mine';
    if (draft.opponentTeam.includes(heroId)) return 'opponent';
    if (draft.bans.includes(heroId)) return 'banned';
    if (screen === 'ban') return aiThinking ? 'disabled' : 'available';
    if (screen === 'duel' && turn === 'me' && !aiThinking) return 'available';
    return 'disabled';
  };

  const teamSlots = (heroes: Hero[], side: 'me' | 'opponent') => (
    <div className="team-slots" aria-label={side === 'me' ? 'Your team' : 'AI team'}>
      {Array.from({ length: 5 }, (_, i) => {
        const hero = heroes[i];
        return hero ? (
          <span key={hero.id} className="team-slot filled" title={hero.name}>
            <HeroArt hero={hero} size={44} />
            <span className="slot-name">{hero.name.split(' ')[0]}</span>
          </span>
        ) : (
          <span key={`empty-${i}`} className="team-slot empty">
            ?
          </span>
        );
      })}
    </div>
  );

  return (
    <main className="game">
      {screen === 'title' && (
        <section className="screen screen-title">
          <p className="kicker">Cloud9 x JetBrains · Category 3 · Event Mini Game</p>
          <h1>PENTADRAFT</h1>
          <p className="tagline">Out-draft the machine in 90 seconds.</p>
          <p className="intro">
            You face a deterministic AI drafter. Ban one hero, pick five from a pool that
            shrinks every round, and let a transparent scoring engine grade your draft —
            synergy, counters, and role balance, all shown. No luck, no hidden numbers.
          </p>
          <ol className="how-to">
            <li>
              <strong>Ban 1 hero</strong> — remove it from the pool for both sides.
            </li>
            <li>
              <strong>Pick 5 heroes in 90 seconds</strong> — the AI picks right after you.
            </li>
            <li>
              <strong>Highest transparent score wins</strong> — every point is explained.
            </li>
          </ol>
          <div className="formula-box">
            <code>score = synergy + counter + balance − duplicate penalty</code>
            <p>
              Role counters: <strong>Striker → Weaver → Vanguard → Warden → Striker</strong>
            </p>
          </div>
          <div className="button-row">
            <button type="button" className="btn btn-primary" onClick={startDuel} data-testid="start-duel">
              Start duel
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => openBoard('title')}
              data-testid="view-board"
            >
              Leaderboard
            </button>
          </div>
          {bestScore() > 0 && <p className="best-line">Best score on this device: {bestScore()}</p>}
          <p className="fine-print">
            All 12 heroes are fictional and original — no VALORANT or League of Legends
            names, artwork, or data. Scores are saved offline on this device only.
          </p>
        </section>
      )}

      {screen === 'ban' && (
        <section className="screen">
          <p className="kicker">Step 1 of 2 — Ban phase</p>
          <h2>Ban one hero</h2>
          <p className="intro">
            Click a hero to ban it. The banned hero leaves the pool for both sides — then
            the AI bans one too, and the 90-second draft begins.
          </p>
          {lastAiBan && (
            <p className="ai-note">AI banned {getHero(lastAiBan).name}. Draft starting…</p>
          )}
          <div className="hero-grid">
            {HEROES.map((hero) => (
              <HeroCard
                key={hero.id}
                hero={hero}
                state={cardState(hero.id)}
                onPick={handleBan}
              />
            ))}
          </div>
        </section>
      )}

      {screen === 'duel' && (
        <section className="screen">
          <div className="duel-header">
            <div className={`timer ${timeLeft <= 15 ? 'timer-low' : ''}`}>
              <span className="timer-label">TIME</span>
              <strong>{formatTime(timeLeft)}</strong>
            </div>
            <div className="timer-bar" aria-label="Time remaining">
              <span
                className={`timer-bar-fill ${timeLeft <= 15 ? 'timer-low' : ''}`}
                style={{ width: `${(timeLeft / DUEL_SECONDS) * 100}%` }}
              />
            </div>
            <p className="turn-line">
              {aiThinking
                ? 'AI is drafting…'
                : `Your pick ${draft.myTeam.length + 1} of 5 — click a hero`}
            </p>
          </div>

          <div className="teams">
            <div className="team-block">
              <h3>
                Your team <span className="live-score">live score: {myPreview.total}</span>
              </h3>
              {teamSlots(myTeamHeroes, 'me')}
            </div>
            <div className="team-block">
              <h3>
                AI team <span className="live-score">live score: {aiPreview.total}</span>
              </h3>
              {teamSlots(aiTeamHeroes, 'opponent')}
            </div>
          </div>

          <div className="hero-grid">
            {HEROES.map((hero) => (
              <HeroCard
                key={hero.id}
                hero={hero}
                state={cardState(hero.id)}
                onPick={handlePick}
                highlight={hero.id === lastAiPick}
              />
            ))}
          </div>
          <p className="fine-print">
            Pool shrinks every pick — a picked hero cannot be picked again (Fearless-style).
            Live scores are computed with the same engine as the final score.
          </p>
        </section>
      )}

      {screen === 'result' && myScore && aiScore && (
        <section className="screen">
          <p className="kicker">Duel complete · Seed #{seed}</p>
          <h2
            className={`verdict ${
              winner === 'me' ? 'verdict-win' : winner === 'opponent' ? 'verdict-loss' : 'verdict-draw'
            }`}
          >
            {winner === 'me'
              ? 'YOU WIN!'
              : winner === 'opponent'
                ? 'AI WINS'
                : 'DRAW'}
          </h2>
          <p className="intro">
            {winner === 'me'
              ? `You out-drafted the machine by ${myScore.total - aiScore.total} points.`
              : winner === 'opponent'
                ? `The AI out-drafted you by ${aiScore.total - myScore.total} points.`
                : `Dead even at ${myScore.total} points each.`}
            {timedOut && ' Time ran out, so the remaining picks were auto-picked.'}
          </p>

          <div className="score-panels">
            <ScoreBreakdownView title="Your draft" breakdown={myScore} />
            <ScoreBreakdownView title="AI draft" breakdown={aiScore} />
          </div>

          <div className="teams result-teams">
            <div className="team-block">
              <h3>Your team</h3>
              {teamSlots(myTeamHeroes, 'me')}
              <p className="team-names">{myTeamHeroes.map((h) => h.name).join(' · ')}</p>
            </div>
            <div className="team-block">
              <h3>AI team</h3>
              {teamSlots(aiTeamHeroes, 'opponent')}
              <p className="team-names">{aiTeamHeroes.map((h) => h.name).join(' · ')}</p>
            </div>
          </div>

          <div className="save-row">
            <label htmlFor="player-name">Save your score:</label>
            <input
              id="player-name"
              data-testid="player-name"
              value={playerName}
              maxLength={20}
              onChange={(e) => setPlayerName(e.target.value)}
              disabled={saved}
            />
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleSave}
              disabled={saved}
              data-testid="save-score"
            >
              {saved ? 'Saved!' : 'Save to leaderboard'}
            </button>
          </div>

          <div className="button-row">
            <button type="button" className="btn btn-primary" onClick={backToTitle} data-testid="play-again">
              Play again
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => openBoard('result')}
              data-testid="view-board-result"
            >
              Leaderboard
            </button>
            <button type="button" className="btn btn-secondary" onClick={backToTitle} data-testid="back-title">
              Back to title
            </button>
          </div>
        </section>
      )}

      {screen === 'board' && (
        <section className="screen">
          <p className="kicker">Offline leaderboard · Top 10 · This device only</p>
          <h2>Leaderboard</h2>
          <LeaderboardTable entries={board} />
          <div className="button-row">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleClearBoard}
              data-testid="clear-board"
            >
              Clear leaderboard
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setScreen(boardFrom === 'result' && myScore ? 'result' : 'title')}
              data-testid="back-from-board"
            >
              Back
            </button>
          </div>
        </section>
      )}

      <footer className="game-footer">
        PENTADRAFT — Cloud9 x JetBrains hackathon · Category 3 · All heroes fictional &amp;
        original · Deterministic engine, no luck, no hidden numbers
      </footer>
    </main>
  );
}
