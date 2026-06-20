interface MohakimCard {
  id: string;
  title: string;
  titleEn: string;
  text: string;
  textAr: string;
  execute: (player: any, game: any) => MohakimResult;
}

interface MohakimResult {
  moneyChange: number;
  goToJail?: boolean;
  jailFreeCard?: boolean;
  collectFromEachPlayer?: number;
  payEachPlayer?: number;
  moveToGo?: boolean;
  drawExtraMohakim?: number;
  drawExtraBoth?: boolean;
  freeMove?: boolean;
  choosePlayerPay?: number;
  choosePropertyGive?: boolean;
}

const MOHAKIM: MohakimCard[] = [
  { id: 'm01', title: 'غرامة الرادار', titleEn: 'Radar Fine', text: 'You were caught on radar! Pay $150 fine.', textAr: 'عدت على رادار ادفع 150 غرامه.', execute: () => ({ moneyChange: -150 }) },
  { id: 'm02', title: 'قضية ضرايب', titleEn: 'Tax Lawsuit', text: 'You lost a tax case! Pay $100.', textAr: 'خسرت قضيه ضرايب ادفع 100 جنيه.', execute: () => ({ moneyChange: -100 }) },
  { id: 'm03', title: 'تعويض اللاعبين', titleEn: 'Player Compensation', text: 'Players suffered because of you! Pay $50 to each player.', textAr: 'بسبب التضرر اللي حصل للاعبين من وجودك ادفع 50 جنيه لكل لاعب.', execute: (p, g) => ({
    moneyChange: -50 * g.players.filter((op: any) => op.id !== p.id && !op.bankrupt).length,
    payEachPlayer: 50,
  })},
  { id: 'm04', title: 'تمن الملحق', titleEn: 'Annex Payment', text: 'Pay $125 for the annex you took.', textAr: 'ادفع 125 جنيه تمن الملحق اللي شيلته.', execute: () => ({ moneyChange: -125 }) },
  { id: 'm05', title: 'بطاقة الخروج', titleEn: 'Get Out Free', text: 'Get out of jail free.', textAr: 'اخرج من السجن مجانا.', execute: () => ({ moneyChange: 0, jailFreeCard: true }) },
  { id: 'm06', title: 'ال Cameras', titleEn: 'Caught on Camera', text: 'Cameras caught you stealing! Go to jail immediately.', textAr: 'الكاميرات شافتك وانت بتسرق اذهب للسجن حالا.', execute: () => ({ moneyChange: 0, goToJail: true }) },
  { id: 'm07', title: 'قضية تعويض', titleEn: 'Lawsuit Win', text: 'You won a lawsuit! Collect $200 compensation.', textAr: 'كسبت قضيه خد 200 جنيه تعويض.', execute: () => ({ moneyChange: 200 }) },
  { id: 'm08', title: 'ترميم البيت', titleEn: 'House Repairs', text: 'Your house collapsed! Pay $75 for repairs.', textAr: 'بيتك اتهد ادفع 75 جنيه للترميمات.', execute: () => ({ moneyChange: -75 }) },
  { id: 'm09', title: 'إصلاحات الشارع', titleEn: 'Street Repairs', text: 'Pay $75 per house and $150 per hotel you own.', textAr: 'لديك بيوت جميله ادفع 75 جنيه على كل بيت و150 على كل فندق.', execute: (p, g) => {
    let houses = 0, hotels = 0;
    g.properties.forEach((prop: any) => {
      if (prop.ownerId === p.id) {
        if (prop.houses === 4) hotels++;
        else houses += prop.houses;
      }
    });
    return { moneyChange: -(houses * 75 + hotels * 150) };
  }},
  { id: 'm10', title: 'عمك بيتجوز', titleEn: 'Uncle\'s Wedding', text: 'Your uncle is getting married! Pay $200.', textAr: 'عمك بيتجوز ادفع 200 جنيه.', execute: () => ({ moneyChange: -200 }) },
   {id: 'm11', title: 'مكافأة عيد ميلاد', titleEn: 'Birthday Bonus', text: 'It\'s your birthday! Collect $100 from the bank.', textAr: 'عيد ميلادك! خذ 100 جنيه من البنك.', execute: () => ({ moneyChange: 100 }) },
   {id : 'm12' , title: 'حادث سيارة', titleEn: 'Car Accident', text: 'You were in a car accident! Pay $150 for damages.', textAr: 'حادث سيارة! ادفع 150 جنيه للتعويضات.', execute: () => ({ moneyChange: -150 }) },
   {id :'m13' , title: 'مرفود' , titleEn: 'Eviction', text: 'You were evicted from your property! Pay $100.', textAr: 'اتطردت من الشغل , ادفع 100 جنيه', execute: () => ({ moneyChange: -100 }) },

   {id : 'm14' , title: 'تأخير', titleEn: 'Late Fee', text: 'You were late on a payment! Pay $50.', textAr: 'تأخرت في دفع الفواتير ادفع 50 جنيه', execute: () => ({ moneyChange: -50 }) },
   {id : 'm15' , title: 'تسوق', titleEn: 'Shopping Spree', text: 'You went on a shopping spree! Pay $125.', textAr: 'ذهبت للتسوق ادفع 125 جنيه', execute: () => ({ moneyChange: -125 }) },
{id : 'm16' , title: 'قضيه تحرش', titleEn: 'Harassment Lawsuit', text: 'You lost a harassment lawsuit! Pay $200 , and go to jail.', textAr: 'خسرت قضيه تحرش ادفع 200 جنيه واذهب للسجن حالا', execute: () => ({ moneyChange: -200 , goToJail: true }) }, 
{id : 'm17' , title: 'حظ جيد' , titleEn: 'Good Luck', text: 'Good luck! Collect $100 from the bank.', textAr: 'حظ سعيد! خد 100 جنيه من البنك.', execute: () => ({ moneyChange: 100 }) },
{id : 'm18' , title: 'حظ سيء' , titleEn: 'Bad Luck', text: 'Bad luck! Pay $100 to the bank.', textAr: 'حظ سيء! ادفع 100 جنيه للبنك.', execute: () => ({ moneyChange: -100 }) },
{id : 'm19' , title: 'اسحب اتنين' , titleEn: 'Draw Two', text: 'Draw two more Mohakim cards.', textAr: 'اسحب كارتين محكمه.', execute: () => ({ moneyChange: 0, drawExtraMohakim: 2 }) },
{id : 'm20' , title: 'اسحب اتنين' , titleEn: 'Draw Two', text: 'Draw two cards , mohakim and hazk.', textAr: 'اسحب كارتين حظك ومحكمه.', execute: () => ({ moneyChange: 0, drawExtraBoth: true }) },
{id : 'm21' , title: ' فاتوره الغاز', titleEn: 'Gas Bill', text: 'Pay your gas bill of $75.', textAr: 'ادفع فاتورة الغاز 75 جنيه.', execute: () => ({ moneyChange: -75 }) },
{id : 'm22' , title: 'فاتورة الكهرباء', titleEn: 'Electricity Bill', text: 'Pay your electricity bill of $75.', textAr: 'ادفع فاتورة الكهرباء 75 جنيه.', execute: () => ({ moneyChange: -75 }) },
{id : 'm23' , title: 'فاتورة الماء', titleEn: 'Water Bill', text: 'Pay your water bill of $50.', textAr: 'ادفع فاتورة الماء 50 جنيه.', execute: () => ({ moneyChange: -50 }) },
{id : 'm24' , title: 'هديه لابنك' , titleEn: 'Gift for Your Son', text: 'Buy a gift for your son. Pay $100.', textAr: 'اشترى هديه لابنك ادفع 100 جنيه.', execute: () => ({ moneyChange: -100 }) },

{id : 'm25' , title: 'حظ جيد' , titleEn: 'Good Luck', text: 'Good luck! Move to GO and collect your salary.', textAr: 'حظ سعيد! انتقل إلى البداية واقبض الراتب.', execute: () => ({ moneyChange: 200, moveToGo: true }) },
{id : 'm26' , title: 'حظ جيد' , titleEn: 'Good Luck' , text: 'Good Luck! , You Can Move To Any Space On The Board.', textAr: 'حظ سعيد! يمكنك الانتقال إلى أي مكان على اللوحة.', execute: () => ({ moneyChange: 0, freeMove: true }) },
{id : 'm27' , title: 'حظ سيء' , titleEn: 'Bad Luck' , text: 'Bad Luck! , Give Any Country To The Player Of Your Choice.', textAr: 'حظ سيء! ادي اي لاعب اي بلد من اختيارك.', execute: () => ({ moneyChange: 0, choosePropertyGive: true }) },
{id : 'm28' , title: 'حظ سيء' , titleEn: 'Bad Luck' , text: 'Bad Luck! , Pay $50 To Each Player.', textAr: 'حظ سيء! ادفع 50 جنيه لكل لاعب.', execute: (p, g) => ({
  moneyChange: -50 * g.players.filter((op: any) => op.id !== p.id && !op.bankrupt).length,
  payEachPlayer: 50,
}) },
{id : 'm29' , title: 'حظ سيء' , titleEn: 'Bad Luck' , text: 'Bad Luck! , Pay $100 to a player of your choice.', textAr: 'حظ سيء! ادفع 100 جنيه للاعب من اختيارك.', execute: () => ({ moneyChange: 0, choosePlayerPay: 100 }) },
];


export function drawMohakim(excludeIds: string[] = []): MohakimCard {
  let available = MOHAKIM.filter(c => !excludeIds.includes(c.id));
  if (available.length === 0) available = [...MOHAKIM];
  return available[Math.floor(Math.random() * available.length)];
}

export function getMohakimById(id: string): MohakimCard | undefined {
  return MOHAKIM.find(c => c.id === id);
}

export type { MohakimCard, MohakimResult };
export { MOHAKIM };
