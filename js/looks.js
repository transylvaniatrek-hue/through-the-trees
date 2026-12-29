/* Who wears what: every story has its own look, so the person at the counter matches what they say.
   kid, teen, adult, mid (some gray) or old; m or w when the words say so, otherwise it varies.
   Then clothes. "any" is ordinary clothes. After ">" is what they wear on the thank-you card, if that's different.
   Skin, hair and colors change from visit to visit. art.js turns these words into clothes. */
T.LOOKS = {
  p01: 'old', p02: 'old glasses', p03: 'old glasses', p04: 'adult any', p05: 'adult any', p06: 'adult jacket', p07: 'old', p08: 'old glasses', p09: 'old', p10: 'adult any',
  p11: 'kid pack', p12: 'kid pack', p13: 'kid pack', p14: 'teen pack', p15: 'old plaid', p16: 'adult pack navy', p17: 'adult scrubs', p18: 'adult cardigan glasses',
  p19: 'mid plaid > mid collar', p20: 'adult any', p21: 'mid w any', p22: 'mid jacket', p23: 'adult plaid > adult plaid cap', p24: 'mid collar', p25: 'adult sweater > adult collar',
  p26: 'adult jacket scarf', p27: 'adult collar', p28: 'adult sweater', p29: 'kid pack', p30: 'adult sweater', p31: 'adult cardigan > adult scrubs', p32: 'adult tie', p33: 'adult apron', p34: 'adult collar glasses', p35: 'adult tie glasses', p36: 'adult scarf',
  p37: 'adult any', p38: 'kid pack', p39: 'old glasses', p40: 'adult sweater', p41: 'mid any', p42: 'teen pack', p43: 'adult tie', p44: 'adult any',
  p45: 'adult any', p46: 'adult any', p47: 'adult any > adult collar', p48: 'adult jacket', p49: 'mid any', p50: 'adult jacket > adult jacket camera',
  p51: 'old', p52: 'mid any', p53: 'adult sweater beanie', p54: 'mid any', p55: 'adult collar aid', p56: 'adult collar shades', p57: 'old', p58: 'adult sweater curls', p59: 'mid plaid glasses', p60: 'teen cap',
  p61: 'adult tie', p63: 'adult any', p64: 'mid plaid', p66: 'adult jacket camera', p67: 'adult plaid', p68: 'adult jacket phones', p69: 'mid sweater phones', p70: 'teen sweater',
  p71: 'adult rescue', p72: 'teen glasses pack', p73: 'teen bees pack', p74: 'teen beret', p75: 'adult sweater', p76: 'mid any glasses', p77: 'adult dark', p78: 'adult collar wheels', p79: 'old glasses', p80: 'old',
  p81: 'adult plaid', p82: 'old glasses', p83: 'kid pack', p84: 'kid sweater > kid dino', p85: 'adult work', p86: 'kid m pack', p87: 'kid sweater', p88: 'old', p89: 'adult m any', p90: 'kid sweater',
  p91: 'mid any', p92: 'old', p93: 'adult any', p94: 'adult collar glasses', p95: 'mid any', p96: 'mid any', p97: 'adult any', p98: 'adult jacket glasses', p99: 'adult any', p100: 'mid plaid phones',
  g01: 'adult org', g02: 'old org', g03: 'adult org', g04: 'mid org', g05: 'adult org', g06: 'adult org', g07: 'adult org', g08: 'mid org glasses', g09: 'adult scrubs org', g10: 'mid org', g11: 'adult org', g12: 'adult fire',
  g13: 'adult scrubs org', g14: 'adult org', g15: 'adult tie org', g16: 'adult org', g17: 'old org', g18: 'adult org', g19: 'adult org', g21: 'mid org', g22: 'adult org phones', g23: 'adult org', g24: 'mid org'
};
T.SPA_LOOKS = [
  /* 0 */ 'old glasses', 'old', 'adult any', 'old', 'adult any', 'old w', 'teen sweater', 'old', 'adult any', 'old glasses',
  /* 10 */ 'mid any', 'old', 'teen pack', 'old', 'teen pack', 'adult any', 'old', 'adult any', 'adult dark glasses', 'kid pack',
  /* 20 */ 'old', 'adult any', 'adult sweater', 'adult sweater', 'old glasses', 'adult beret', 'adult any', 'teen glasses pack', 'old', 'old glasses',
  /* 30 */ 'adult any', 'old', 'mid collar', 'kid pack', 'old plaid', 'mid any', 'old', 'adult any', 'adult scarf', 'adult sweater',
  /* 40 */ 'old', 'adult beret', 'mid pack', 'old', 'adult apron', 'teen pack', 'adult any', 'mid tie', 'old glasses', 'adult any',
  /* 50 */ 'adult any', 'adult scarf glasses', 'teen frog', 'old', 'mid any', 'mid collar', 'mid collar', 'adult tie', 'teen cap', 'adult any',
  /* 60 */ 'mid work', 'adult any', 'old glasses', 'adult cat', 'mid plaid', 'old', 'old', 'adult any', 'teen sweater', 'adult jacket',
  /* 70 */ 'old w', 'adult glasses scarf', 'old', 'adult any'
];
T.lookOf = function (c) { return (c.k === 'spa' ? T.SPA_LOOKS[c.iss] : T.LOOKS[c.story]) || ''; };
