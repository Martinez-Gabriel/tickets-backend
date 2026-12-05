/**
 * Normaliza un nombre o apellido para guardarlo prolijo, sin importar cómo lo
 * escribió la persona: cada palabra con la primera letra en mayúscula y el
 * resto en minúscula, sin espacios de más.
 *
 *   "JULIO"        -> "Julio"
 *   "de hoyos"     -> "De Hoyos"
 *   "  MARÍA   josé " -> "María José"
 */
export function formatName(value: string | null | undefined): string {
  return (value ?? '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLocaleLowerCase('es-AR')
    .replace(
      /(^|[\s\-'’])(\p{L})/gu,
      (_match, sep: string, letter: string) =>
        sep + letter.toLocaleUpperCase('es-AR'),
    );
}
