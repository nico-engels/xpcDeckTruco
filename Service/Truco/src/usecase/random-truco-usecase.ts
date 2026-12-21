

export class RandomTrucoUsecase
{
  constructor(
  ) {}

  public generateDeckCards(count: number): string[] {
    /*      Truco Paulista 40 cartas
            4  5  6  7  Q  J  K  A  2  3
        ♦   0  1  2  3  4  5  6  7  8  9
        ♠  10 11 12 13 14 15 16 17 18 19
        ♥  20 21 22 23 24 25 26 27 28 29
        ♣  30 31 32 33 34 35 36 37 38 39
    */
    const cardsNumbers = new Set<number>();
    while (cardsNumbers.size < count) cardsNumbers.add(Math.floor(Math.random() * 40));

    const ranks: string[] = ['4', '5', '6', '7', 'Q', 'J', 'K', 'A', '2', '3'];
    const suits: string[] = ['♦', '♠', '♥', '♣'];

    return Array.from(cardsNumbers)
      .map(value => (ranks[value % 10] + suits[Math.floor(value / 10)]));
  }

}