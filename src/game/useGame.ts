import { useCallback, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createSession, transition, type GameAction, type GameSession } from './engine';
import { createPersistence } from './storage';

const persistence = createPersistence(AsyncStorage);

export function useGame() {
  const [session, setSession] = useState<GameSession | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [loadingAttempt, setLoadingAttempt] = useState(0);
  const saveGeneration = useRef(0);

  useEffect(() => {
    let active = true;
    setLoadError(false);
    persistence.load().then(saved => {
      if (active) setSession(saved ?? createSession());
    }).catch(() => { if (active) setLoadError(true); });
    return () => { active = false; };
  }, [loadingAttempt]);

  const save = useCallback((value: GameSession) => {
    const generation = ++saveGeneration.current;
    persistence.save(value).then(() => {
      if (generation === saveGeneration.current) setSaveError(false);
    }).catch(() => {
      if (generation === saveGeneration.current) setSaveError(true);
    });
  }, []);

  useEffect(() => { if (session) save(session); }, [session, save]);

  const dispatch = useCallback((action: GameAction) => {
    setSession(previous => previous ? transition(previous, action) : previous);
  }, []);

  return {
    session, dispatch, loadError, saveError,
    retryLoad: () => setLoadingAttempt(value => value + 1),
    retrySave: () => { if (session) save(session); },
  };
}
