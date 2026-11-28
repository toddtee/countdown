// Letter runs that shouldn't appear in a conundrum shown to a class, whether
// in a scramble or an answer. Matching is by substring, so this errs on the side
// of caution: a scramble like GRAPEDIRT is dropped for containing RAPE. That's
// fine, as there are plenty of conundrums to go round and the subject ones are
// reshuffled until they're clean.
export const BANNED_FRAGMENTS = [
    'anal', 'anus', 'arse', 'ass', 'bastard', 'bitch', 'bollock', 'boner', 'bonk', 'boob', 'booty', 'bra',
    'bugger', 'bum', 'bung', 'butt', 'clit', 'cock', 'coke', 'condom', 'crap', 'cum',
    'cunt', 'damn', 'dick', 'dildo', 'drug', 'dyke', 'erotic', 'fag', 'fanny', 'fart',
    'filth', 'fuck', 'gay', 'genital', 'grope', 'hell', 'hoe', 'homo', 'horny', 'hump', 'incest',
    'jizz', 'kill', 'kink', 'knob', 'lesbo', 'lewd', 'lust', 'naked', 'milf', 'nazi', 'nigg', 'nip',
    'nob', 'nude', 'nudi', 'nympho', 'orgasm', 'orgy', 'orgie', 'pant', 'pee', 'penis',
    'perv', 'piss', 'poo', 'porn', 'prick', 'prat', 'pube', 'pubic', 'puss', 'queer',
    'rape', 'rapist', 'rectum', 'saucy', 'scrot', 'semen', 'sex', 'shag', 'shit', 'slag', 'slut',
    'smut', 'snog', 'sod', 'sperm', 'spunk', 'strip', 'suck', 'tart', 'teat', 'testic',
    'tit', 'toss', 'turd', 'twat', 'urin', 'vagin', 'vibrat', 'vulva', 'wank', 'wee',
    'whore', 'willy', 'xxx'
];

export const isClean = (text) => {
    const lower = text.toLowerCase();
    return !BANNED_FRAGMENTS.some(fragment => lower.includes(fragment));
};
