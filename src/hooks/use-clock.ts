import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

// Devolve a data/hora atual e atualiza sozinha: a cada 30 segundos e quando o app volta ao primeiro plano.
// Assim a saudação e os horários da tela mudam sem precisar reabrir o app.
export function useClock(): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const tick = () => setNow(new Date());
    const timer = setInterval(tick, 30_000);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') tick();
    });

    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, []);

  return now;
}
