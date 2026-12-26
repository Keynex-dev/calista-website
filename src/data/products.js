/* The seven pieces of Volume 01. Names, prices, colours, sizes and cloth as listed on calistaclothing.com. */
const shop = handle => `https://calistaclothing.com/products/${handle}`
const sheet = (...names) => names.map(n => `/img/sheet/${n}.avif`)
const cut = (...names) => names.map(n => `/img/polo/${n}-720.webp`)
const jersey = [['Cloth', 'Single jersey, 100% cotton, 230 gsm'], ['Cut', 'Super oversize'], ['Print', 'Direct to garment'], ['Sizes', 'S to 2XL'], ['Care', 'Gentle hand wash, iron inside out']]

export const products = [
  {
    id: 'packman', no: 'A1', short: 'Packman', name: 'Packman Super Oversize Graphic T', price: '4,990', url: shop('packman-super-oversize-graphic-t'),
    note: "The maze fills the back and the ghosts wait on the chest. Nobody's caught you yet.", facts: jersey,
    colours: [{ id: 'white', name: 'White', hex: '#f3efe8', pics: sheet('packman-4420', 'packman-4406', 'packman-4417') }, { id: 'black', name: 'Black', hex: '#1b1814', dark: true, pics: sheet('packman-4468', 'packman-4461') }],
  },
  {
    id: 'daily', no: 'A2', short: 'Daily Culture', name: 'Daily Culture Graphic T', price: '5,450', url: shop('daily-culture-graphic-t'),
    note: "Yesterday's front page on today's back, torn edges and all.", facts: jersey,
    colours: [{ id: 'brown', name: 'Light Brown', hex: '#cf9f5f', pics: sheet('daily-4146', 'daily-4147', 'daily-4223', 'daily-4213') }],
  },
  {
    id: 'cassette', no: 'A3', short: 'Cassette Culture', name: 'Cassette Culture Crop Shirt', price: '4,750', url: shop('cassette-culture-crop-shirt'),
    note: 'Our first crop shirt. The tape on the pocket is stitched, not printed. Lift the collar and there is a surprise under it.',
    facts: [['Cloth', 'Linen'], ['Cut', 'Oversize crop, relaxed'], ['Detail', 'Embroidered pocket'], ['Sizes', 'S to 2XL'], ['In the photos', 'He wears Large, she wears Small']],
    colours: [{ id: 'beige', name: 'Beige', hex: '#e9dcc8', pics: sheet('cassette-4817', 'cassette-4755', 'cassette-4750', 'cassette-4824') }],
  },
  {
    id: 'soul', no: 'A4', short: "Based 90's", name: "Based 90's Long Sleeve", price: '5,390', url: shop('based-90s-long-sleeve'),
    note: 'Black linen to wear open, like a jacket. The chest says it in thread: digital heart, analog soul.',
    facts: [['Cloth', 'Linen'], ['Cut', 'Oversize crop, relaxed, long sleeve'], ['Detail', 'Embroidered chest'], ['Sizes', 'S to XL'], ['In the photos', 'He wears Large, she wears Small']],
    colours: [{ id: 'black', name: 'Black', hex: '#1b1814', dark: true, pics: sheet('soul-5309', 'soul-5281', 'soul-5277', 'soul-5287') }],
  },
  {
    id: 'pant', no: 'A5', short: 'Barrel Look', name: "90's Barrel Look Oversize Pant", price: '7,400', url: shop('90s-barrel-look-oversize-pant'),
    note: "Four buttons, red stitching, and legs as wide as the ones in your uncle's wedding photos.",
    facts: [['Cloth', '35% cotton, 36.5% rayon, 28.5% polyester'], ['Cut', 'Oversize barrel'], ['Detail', 'Embroidered patch'], ['Sizes', 'S to 2XL'], ['In the photos', 'He wears Large (32), she wears Medium (30)']],
    colours: [{ id: 'black', name: 'Black', hex: '#1b1814', dark: true, pics: sheet('pant-5318', 'pant-4667', 'pant-4651', 'pant-4735', 'pant-4660') }],
  },
  {
    id: 'oldschool', no: 'A6', short: 'Old School', name: 'Old School Graphic T', price: '5,390', url: shop('old-school-graphic-t'),
    note: 'A whole wall of things we used to own, printed across the back. Reported missing: our first screens.', facts: jersey,
    colours: [{ id: 'orange', name: 'Orange', hex: '#f0914b', pics: sheet('oldschool-4271', 'oldschool-4262', 'oldschool-4283') }, { id: 'grey', name: 'Grey', hex: '#5d514b', dark: true, pics: sheet('oldschool-4359', 'oldschool-4365') }],
  },
  {
    id: 'polo', no: 'A7', short: 'Polo 1990', name: 'Mens Polo 1990', price: '6,190', url: shop('mens-polo-1990'),
    note: 'Named after the year. Striped collar, striped cuffs, and the decade signed on the chest.',
    facts: [['Cloth', 'Piqué'], ['Cut', 'Body fit'], ['Print', 'Screen print'], ['Sizes', 'S to 3XL'], ['In the photos', 'He wears Large']],
    colours: [
      { id: 'white', name: 'White', hex: '#f4eadd', pics: sheet('polo-4828'), cuts: cut('white-side', 'white-back') },
      { id: 'teal', name: 'Teal Blue', hex: '#a9d5dc', pics: sheet('polo-4857'), cuts: cut('teal-side', 'teal-back') },
      { id: 'beige', name: 'Beige', hex: '#eccfb9', pics: sheet('polo-4897'), cuts: cut('beige-side', 'beige-back') },
      { id: 'black', name: 'Black', hex: '#1b1814', dark: true, pics: sheet('polo-4930', 'polo-4940'), cuts: cut('black-back') },
    ],
  },
]
