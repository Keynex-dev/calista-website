/* Fourteen posts from @calista_sl_, for the picture disc. */
const post = (code, alt, kind = 'p') => ({ alt, url: `https://www.instagram.com/${kind}/${code}/`, img: `/img/ig/${code}.avif` })
const reel = (code, alt) => post(code, alt, 'reel')

export const posts = [
  post('DhP7CLyFzft', 'White Packman tees around a blue chair'),
  reel('Df4caKEngi0', 'A 97 long-layered tee in front of a rail of clothes'),
  reel('DhDITqWFao5', 'Two Cassette Culture shirts and two tote bags'),
  post('Dgm1zkPmCc7', 'Camouflage utility pant, front'),
  post('DhFuWzPk0fI', 'The orange Old School tee, and a man taking a photo'),
  post('DdENz2eGOfT', 'White tee with a small chest print'),
  reel('DhNh4HOiwt9', 'A profile in black and white, sunglasses on'),
  reel('DebupHgMiui', 'Denim shorts on a patterned rug'),
  post('DhP7moQjsdF', 'Two friends in linen shirts in a mirror'),
  reel('DguhL1mhUYX', 'Camouflage utility pant with a white top'),
  reel('DfPN_uwsmoJ', 'Back print of a loaded van at sunset'),
  post('DhP5UzmCVuB', 'The Barrel Look pant, standing'),
  reel('Df107z7hRBH', 'Wide jeans, one pair ripped at the knee'),
  post('Dc3QP9CmPTS', 'Matching dark barrel jeans'),
]
