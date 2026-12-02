/**
 * Card flip animation shared by the Login and Register pages.
 * flipOut: the card turns edge-on (0deg -> 90deg) and stays hidden.
 * flipIn : the new card turns in from the other side (-90deg -> 0deg).
 */

const PERSPECTIVE = 'perspective(1400px)';
const DURATION = 380;

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    !!window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export async function flipOut(card: HTMLElement | null): Promise<void> {
  if (!card || prefersReducedMotion()) {
    return;
  }

  const animation = card.animate(
    [
      { transform: `${PERSPECTIVE} rotateY(0deg)`, opacity: 1 },
      { transform: `${PERSPECTIVE} rotateY(90deg)`, opacity: 0.35 }
    ],
    {
      duration: DURATION,
      easing: 'ease-in',
      fill: 'forwards'
    }
  );

  try {
    await animation.finished;
  } catch {
    // animation was cancelled, nothing to do
  }
}

export function flipIn(card: HTMLElement | null): void {
  if (!card || prefersReducedMotion()) {
    return;
  }

  // Remove the "hidden" state left by an earlier flipOut
  // (the Login page stays cached when you go to Register).
  card.getAnimations().forEach(animation => animation.cancel());

  card.animate(
    [
      { transform: `${PERSPECTIVE} rotateY(-90deg)`, opacity: 0.35 },
      { transform: `${PERSPECTIVE} rotateY(0deg)`, opacity: 1 }
    ],
    {
      duration: DURATION,
      easing: 'ease-out'
    }
  );
}