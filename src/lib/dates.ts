// Outils pour les colonnes @db.Date (jour sans heure)

// Prisma renvoie un jour en Date à minuit UTC : on le renvoie au format YYYY-MM-DD, comme dans la doc
export const toDay = (date: Date) => date.toISOString().slice(0, 10)

// Pareil pour une date facultative
export const toDayOrNull = (date: Date | null) => (date === null ? null : toDay(date))

// Date du jour côté serveur, au format YYYY-MM-DD (heure locale, pour pouvoir saisir aujourd'hui juste après minuit)
export function today(): string {
    const now = new Date()
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

// Champ facultatif d'un body : undefined ne touche pas la colonne, null l'efface
export const toDateOrNull = (value: string | null | undefined) =>
    value === undefined || value === null ? value : new Date(value)
