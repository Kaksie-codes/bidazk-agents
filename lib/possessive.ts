/** "Bassey Mobile Hub" → "Bassey Mobile Hub's"; "Udo Gadgets & Accessories" → "Udo Gadgets & Accessories'". */
export const possessive = (name: string) => (/s$/i.test(name) ? `${name}’` : `${name}’s`);
