/** Lets the controls of the stage talk to the 3D scene without loading its code. */
export const sceneBus: { dolly: (k: number) => void } = { dolly: () => {} };
