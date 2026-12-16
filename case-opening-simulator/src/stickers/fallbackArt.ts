// Only a catalog number and a fixed palette can enter this display-only SVG.
export function stickerBadgeSvg(id: string) {
  const match = /^(sticker|crate)-(\d{1,8})$/.exec(id)
  const number = match?.[2] ?? ''
  const palette = ['#89e9f8', '#ffbc80', '#bca8ff', '#7fe5ba', '#f991c4', '#fae079']
  const tint = palette[Number(number) % palette.length]
  const outline = match?.[1] === 'crate'
    ? 'M27 67a53 53 0 0 1 106 0v26a53 53 0 0 1-106 0Z'
    : 'M80 9L144 46V113L80 151L16 113V46Z'
  const motif = [
    'M80 26L89 46L111 54L89 62L80 83L71 62L49 54L71 46Z',
    'M48 51L63 33H97L112 51L80 82ZM56 51H104M69 51L80 74L91 51L80 35Z',
    'M56 75L83 31H105L85 54H104L69 81L77 62Z',
    'M51 46L70 57L80 32L90 57L109 46L99 72H61Z',
  ][Math.floor(Number(number) / palette.length) % 4]
  return '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160">' +
    '<defs><linearGradient id="foil" x2="1" y2="1"><stop stop-color="#fff"/><stop offset=".48" stop-color="' +
    tint + '"/><stop offset="1" stop-color="#8396ca"/></linearGradient></defs>' +
    '<path d="' + outline + '" fill="#14223a" stroke="url(#foil)" stroke-width="7"/>' +
    '<path d="' + motif + '" fill="url(#foil)" stroke="#14223a" stroke-width="2"/>' +
    '<path d="M37 87H123" stroke="' + tint + '" stroke-width="2"/>' +
    '<text x="80" y="115" font-family="sans-serif" font-size="' + (number.length > 5 ? 18 : 28) +
    '" font-weight="bold" text-anchor="middle" fill="#f3fbff">' + number + '</text></svg>'
}

export function stickerBadgeUrl(id: string) {
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(stickerBadgeSvg(id))
}
