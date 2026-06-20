interface HazakCard {
  id: string;
  title: string;
  titleEn: string;
  text: string;
  textAr: string;
  execute: (player: any, game: any) => HazakResult;
}

interface HazakResult {
  moneyChange: number;
  moveTo?: number;
  moveBy?: number;
  goToJail?: boolean;
  jailFreeCard?: boolean;
  collectFromEachPlayer?: number;
  payEachPlayer?: number;
  skipTurn?: boolean;
  freeMove?: boolean;
}

const HAZAK: HazakCard[] = [
  { id: 'h01', title: 'البداية', titleEn: 'Back to Start', text: 'Go to GO and collect your salary.', textAr: 'اذهب إلى البداية واقبض الراتب.', execute: () => ({ moneyChange: 200, moveTo: 0 }) },
  { id: 'h02', title: 'ضريبة الدخل', titleEn: 'Income Tax', text: 'Pay income tax of $75.', textAr: 'ادفع ضريبة دخل 75 جنيه.', execute: () => ({ moneyChange: -75 }) },
  { id: 'h03', title: 'اليانصيب', titleEn: 'Lottery Win', text: 'Congratulations! You won the lottery! Collect $100.', textAr: 'مبروك كسبت اليانصيب 100 جنيه.', execute: () => ({ moneyChange: 100 }) },
  { id: 'h04', title: 'أرباح الأسهم', titleEn: 'Stock Dividends', text: 'Collect your stock dividends of $125.', textAr: 'استلم أرباح أسهم 125 جنيه.', execute: () => ({ moneyChange: 125 }) },
  { id: 'h05', title: 'مصاريف المستشفى', titleEn: 'Hospital Bills', text: 'Your aunt is in the hospital! Pay $200 for treatment.', textAr: 'خالتك في المستشفى ادفع مصاريف علاج 200 جنيه.', execute: () => ({ moneyChange: -200 }) },
  { id: 'h06', title: 'تقدم', titleEn: 'Move Forward', text: 'Advance 3 spaces.', textAr: 'تقدم 3 خانات.', execute: () => ({ moneyChange: 0, moveBy: 3 }) },
  { id: 'h07', title: 'رجع', titleEn: 'Go Back', text: 'Go back 3 spaces.', textAr: 'ارجع 3 خانات.', execute: () => ({ moneyChange: 0, moveBy: -3 }) },
  { id: 'h08', title: 'السجن', titleEn: 'Jail Time', text: 'You are too funny! Go to jail immediately.', textAr: 'انت كثير الهزار اذهب للسجن حالا.', execute: () => ({ moneyChange: 0, goToJail: true }) },
  { id: 'h09', title: 'بطاقة الخروج', titleEn: 'Get Out Free', text: 'Get out of jail free. Keep or trade this card.', textAr: 'اخرج من السجن مجانا, احتفظ بالكارت او بيعه.', execute: () => ({ moneyChange: 0, jailFreeCard: true }) },
  { id: 'h10', title: 'ادفع للجميع', titleEn: 'Pay Everyone', text: 'Pay $50 to every player.', textAr: 'ادفع لكل نفر 50 جنيه.', execute: (p, g) => ({
    moneyChange: -50 * g.players.filter((op: any) => op.id !== p.id && !op.bankrupt).length,
    payEachPlayer: 50,
  })},
  { id: 'h11', title: 'كل سنة وانت طيب', titleEn: 'Birthday!', text: 'Happy birthday! Collect $30 from every player.', textAr: 'كل سنه وانت طيب, خد من كل لاعب 30 جنيه.', execute: (p, g) => ({
    moneyChange: 30 * g.players.filter((op: any) => op.id !== p.id && !op.bankrupt).length,
    collectFromEachPlayer: 30,
  })},
  { id: 'h12', title: 'الورث', titleEn: 'Inheritance', text: 'A relative passed away. Collect $200 inheritance.', textAr: 'حد فالعيله الله يرحمه, خد 200 جنيه ورث.', execute: () => ({ moneyChange: 200 }) },
  { id: 'h13', title: 'مصاريف الجامعة', titleEn: 'University Fees', text: 'Pay university fees of $100.', textAr: 'ادفع مصاريف الجامعه 100 جنيه.', execute: () => ({ moneyChange: -100 }) },
  { id: 'h14', title: 'مسابقة', titleEn: 'Competition Win', text: 'Congratulations! You won a competition! Collect $175.', textAr: 'مبروك كسبت ف مسابقه خد 175 جنيه.', execute: () => ({ moneyChange: 175 }) },
  {id :'h15' , title: 'لبس ابنك' , titleEn: 'Son\'s clthing', text: 'Your son needs new clothes! Pay $100.', textAr: 'ابنك محتاج هدوم جديده ادفع 100 جنيه', execute: () => ({ moneyChange: -100 }) },
  {id :'h16' , title: 'تأجير', titleEn: 'Rent Income', text: 'You rented out your property! Collect $150.', textAr: 'أجرت عقارك خد 150 جنيه', execute: () => ({ moneyChange: 150 }) },
  {id: 'h17', title: 'تأخير', titleEn: 'Late Fee', text: 'You paid your bills late! Pay $50.', textAr: 'تأخرت في دفع الفواتير ادفع 50 جنيه', execute: () => ({ moneyChange: -50 }) },
  {id: 'h18' , title: ' تسوق', titleEn: 'Shopping Spree', text: 'You went on a shopping spree! Pay $125.', textAr: 'ذهبت للتسوق ادفع 125 جنيه', execute: () => ({ moneyChange: -125 }) },
{id: 'h19', title: 'مكافأة العمل', titleEn: 'Work Bonus', text: 'You got a bonus at work! Collect $100.', textAr: 'حصلت على مكافأة في العمل خد 100 جنيه', execute: () => ({ moneyChange: 100 }) },
{id: 'h20' , title: 'منع اللعب' , titleEn: 'Game Ban', text: 'You were banned from the game! Skip your next turn.', textAr: 'تم طردك انتظر دور', execute: () => ({ moneyChange: 0, skipTurn: true }) },
{id : 'h21' , title: 'قرار ازالة' , titleEn: 'Eviction Notice', text: 'You received an eviction notice! Pay $150.', textAr: 'جالك قرار ازالة ادفع 150 جنيه', execute: () => ({ moneyChange: -150 }) },
{id : 'h22' , title: 'تأمين', titleEn: 'Insurance Payout', text: 'Your insurance paid out! Collect $200.', textAr: 'تأمينك دفع لك خد 200 جنيه', execute: () => ({ moneyChange: 200 }) },
{id: 'h23' , title: 'بونص فالشغل', titleEn: 'Work Bonus', text: 'You got a bonus at work! Collect $150.', textAr: 'حصلت على مكافأة في العمل خد 150 جنيه', execute: () => ({ moneyChange: 150 }) },
{id: 'h24' , title: 'بيع بلد' , titleEn: 'Land Sale', text: 'You sold a piece of land! Collect $250.', textAr: 'بعت قطعة أرض خد 250 جنيه', execute: () => ({ moneyChange: 250 }) },
{id: 'h25' , title: 'تأجير عقار', titleEn: 'Property Rental', text: 'You rented out a property! Collect $100.', textAr: 'أجرت عقار خد 100 جنيه', execute: () => ({ moneyChange: 100 }) },
{id: 'h26' , title: 'مصاريف السيارة', titleEn: 'Car Expenses', text: 'Your car broke down! Pay $75 for repairs.', textAr: 'سيارتك تعطلت ادفع 75 جنيه للترميمات', execute: () => ({ moneyChange: -75 }) },
{id: 'h27' , title: 'مكافأة الأداء', titleEn: 'Performance Bonus', text: 'You got a performance bonus! Collect $125.', textAr: 'حصلت على مكافأة أداء خد 125 جنيه', execute: () => ({ moneyChange: 125 }) },
{id: 'h28' , title: 'حظ سعيد' , titleEn: 'Good Luck', text: 'Good luck! Move to any space on the board.', textAr: 'حظ سعيد! انتقل إلى أي مكان على اللوحة.', execute: () => ({ moneyChange: 0, freeMove: true }) },
];

export function drawHazak(excludeIds: string[] = []): HazakCard {
  let available = HAZAK.filter(c => !excludeIds.includes(c.id));
  if (available.length === 0) available = [...HAZAK];
  return available[Math.floor(Math.random() * available.length)];
}

export function getHazakById(id: string): HazakCard | undefined {
  return HAZAK.find(c => c.id === id);
}

export type { HazakCard, HazakResult };
export { HAZAK };
