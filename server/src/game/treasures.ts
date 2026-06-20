import { getMap } from './maps';

interface TreasureCard {
  id: string;
  title: string;
  description: string;
  effect: 'positive' | 'negative' | 'mixed';
  category: 'wealth' | 'travel' | 'penalty' | 'bonus' | 'social' | 'building' | 'rare';
  execute: (player: any, game: any) => { message: string; moneyChange: number };
}

const TREASURES: TreasureCard[] = [
  { id: 't001', title: 'Pharaohs Treasure', description: 'You discovered a hidden pharaoh tomb. Collect $500.', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} discovered a pharaoh tomb! +$500`, moneyChange: 500 }) },
  { id: 't002', title: 'Nile Flood', description: 'The Nile floods your farmland. Pay $200 for repairs.', effect: 'negative', category: 'penalty', execute: (p) => ({ message: `${p.username} pays $200 for flood repairs`, moneyChange: -200 }) },
  { id: 't003', title: 'Tourism Boom', description: 'Tourism spikes! Collect $150 from each player.', effect: 'positive', category: 'social', execute: (p, g) => ({ message: `${p.username} collects $150 from each player during tourism boom`, moneyChange: 150 * (g.players.filter((op: any) => op.id !== p.id && !op.bankrupt).length) }) },
  { id: 't004', title: 'Gold Discovery', description: 'Gold found in the Eastern Desert. Collect $300.', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} found gold! +$300`, moneyChange: 300 }) },
  { id: 't005', title: 'Ancient Artifact', description: 'You found an ancient artifact worth $250 at the market.', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} sold an ancient artifact for $250`, moneyChange: 250 }) },
  { id: 't006', title: 'Desert Storm', description: 'A sandstorm damages your property. Pay $150.', effect: 'negative', category: 'penalty', execute: (p) => ({ message: `${p.username} pays $150 for storm damage`, moneyChange: -150 }) },
  { id: 't007', title: 'Canal Investment', description: 'Your Suez Canal shares pay dividends. Collect $200.', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} collects canal dividends: +$200`, moneyChange: 200 }) },
  { id: 't008', title: 'Economic Reform', description: 'New economic policies boost your income. Collect $175.', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} benefits from reforms: +$175`, moneyChange: 175 }) },
  { id: 't009', title: 'Market Crash', description: 'Stock market crashes! Lose $300.', effect: 'negative', category: 'penalty', execute: (p) => ({ message: `${p.username} loses $300 in market crash`, moneyChange: -300 }) },
  { id: 't010', title: 'Real Estate Boom', description: 'Property values soar! Collect $100 per property you own.', effect: 'positive', category: 'building', execute: (p, g) => ({ message: `${p.username} earns $100 per property during boom`, moneyChange: 100 * p.properties.length }) },
  { id: 't011', title: 'Inheritance', description: 'You inherited wealth from a distant relative. Collect $350.', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} receives inheritance: +$350`, moneyChange: 350 }) },
  { id: 't012', title: 'Tax Audit', description: 'Government tax audit. Pay $250.', effect: 'negative', category: 'penalty', execute: (p) => ({ message: `${p.username} pays $250 tax audit`, moneyChange: -250 }) },
  { id: 't013', title: 'Festival Season', description: 'It is festival season! Collect $100 from every player.', effect: 'positive', category: 'social', execute: (p, g) => ({ message: `${p.username} collects festival bonuses`, moneyChange: 100 * (g.players.filter((op: any) => op.id !== p.id && !op.bankrupt).length) }) },
  { id: 't014', title: 'Bank Error', description: 'Bank error in your favor. Collect $200.', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} benefits from bank error: +$200`, moneyChange: 200 }) },
  { id: 't015', title: 'Medical Bill', description: 'Unexpected medical expenses. Pay $150.', effect: 'negative', category: 'penalty', execute: (p) => ({ message: `${p.username} pays $150 medical bill`, moneyChange: -150 }) },
  { id: 't016', title: 'Scholarship Fund', description: 'You receive a research grant. Collect $250.', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} receives grant: +$250`, moneyChange: 250 }) },
  { id: 't017', title: 'Hotel Renovation', description: 'Your hotels need urgent renovation. Pay $100 per hotel.', effect: 'negative', category: 'building', execute: (p, g) => {
    const hotelCount = p.properties.filter((id: number) => {
      const prop = g.properties.find((gp: any) => gp.spaceId === id);
      return prop && prop.houses >= 4;
    }).length;
    return { message: `${p.username} pays $100 per hotel for renovation`, moneyChange: -100 * hotelCount };
  }},
  { id: 't018', title: 'Trade Route', description: 'New trade route opens! Collect $225.', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} profits from new trade route: +$225`, moneyChange: 225 }) },
  { id: 't019', title: 'Insurance Claim', description: 'Insurance pays out for recent damage. Collect $175.', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} receives insurance: +$175`, moneyChange: 175 }) },
  { id: 't020', title: 'Salary Raise', description: 'You got promoted! Collect $150.', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} got a raise: +$150`, moneyChange: 150 }) },
  { id: 't021', title: 'Charity Donation', description: 'You donate to charity. Pay $100.', effect: 'negative', category: 'penalty', execute: (p) => ({ message: `${p.username} donates $100 to charity`, moneyChange: -100 }) },
  { id: 't022', title: 'Oil Strike', description: 'Oil discovered on your land! Collect $400.', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} strikes oil! +$400`, moneyChange: 400 }) },
  { id: 't023', title: 'Wedding Gift', description: 'You attended a royal wedding. Collect $125.', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} receives wedding gift: +$125`, moneyChange: 125 }) },
  { id: 't024', title: 'Property Tax', description: 'Annual property tax due. Pay $200.', effect: 'negative', category: 'penalty', execute: (p) => ({ message: `${p.username} pays $200 property tax`, moneyChange: -200 }) },
  { id: 't025', title: 'Lucky Lottery', description: 'You won the national lottery! Collect $500.', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} wins lottery! +$500`, moneyChange: 500 }) },
  { id: 't026', title: 'Business Expansion', description: 'Your business expands. Collect $100 for each station you own.', effect: 'positive', category: 'building', execute: (p, g) => {
    const stationCount = p.properties.filter((id: number) => {
      const space = getMap(g.mapId).spaces[id];
      return space && space.type === 'station';
    }).length;
    return { message: `${p.username} earns $100 per station`, moneyChange: 100 * stationCount };
  }},
  { id: 't027', title: 'School Fees', description: 'School tuition fees due. Pay $100.', effect: 'negative', category: 'penalty', execute: (p) => ({ message: `${p.username} pays $100 school fees`, moneyChange: -100 }) },
  { id: 't028', title: 'Harvest Season', description: 'Great harvest this year! Collect $200.', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} profits from harvest: +$200`, moneyChange: 200 }) },
  { id: 't029', title: 'Technology Grant', description: 'You received a tech innovation grant. Collect $300.', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} receives tech grant: +$300`, moneyChange: 300 }) },
  { id: 't030', title: 'Road Repairs', description: 'Roads near your property need repairs. Pay $125.', effect: 'negative', category: 'penalty', execute: (p) => ({ message: `${p.username} pays $125 for road repairs`, moneyChange: -125 }) },
  { id: 't031', title: 'Diplomatic Mission', description: 'Your diplomatic mission succeeds. Collect $250.', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} diplomatic success: +$250`, moneyChange: 250 }) },
  { id: 't032', title: 'Coin Collection', description: 'You found rare coins. Collect $180.', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} found rare coins: +$180`, moneyChange: 180 }) },
  { id: 't033', title: 'Construction Delay', description: 'Construction delays cost you. Pay $175.', effect: 'negative', category: 'penalty', execute: (p) => ({ message: `${p.username} pays $175 delay costs`, moneyChange: -175 }) },
  { id: 't034', title: 'Silk Road Trade', description: 'Silk Road trade brings profits. Collect $275.', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} silk road profits: +$275`, moneyChange: 275 }) },
  { id: 't035', title: 'Birthday Gift', description: 'It is your birthday! Collect $50 from each player.', effect: 'positive', category: 'social', execute: (p, g) => ({ message: `${p.username} collects birthday gifts`, moneyChange: 50 * (g.players.filter((op: any) => op.id !== p.id && !op.bankrupt).length) }) },
  { id: 't036', title: 'Library Fine', description: 'Overdue library books. Pay $50.', effect: 'negative', category: 'penalty', execute: (p) => ({ message: `${p.username} pays $50 library fine`, moneyChange: -50 }) },
  { id: 't037', title: 'Investment Return', description: 'Your investments pay off. Collect $350.', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} investment returns: +$350`, moneyChange: 350 }) },
  { id: 't038', title: 'Moving Costs', description: 'Moving to a new location costs $100.', effect: 'negative', category: 'penalty', execute: (p) => ({ message: `${p.username} pays $100 moving costs`, moneyChange: -100 }) },
  { id: 't039', title: 'Art Exhibition', description: 'Your art exhibition is a hit! Collect $225.', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} art exhibition success: +$225`, moneyChange: 225 }) },
  { id: 't040', title: 'Weather Damage', description: 'Severe weather damages property. Pay $300.', effect: 'negative', category: 'penalty', execute: (p) => ({ message: `${p.username} pays $300 for weather damage`, moneyChange: -300 }) },
  { id: 't041', title: 'Film Location', description: 'Your property used as a film location. Collect $250.', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} film location fee: +$250`, moneyChange: 250 }) },
  { id: 't042', title: 'Suez Canal Dividend', description: 'Suez Canal annual dividend. Collect $200.', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} canal dividend: +$200`, moneyChange: 200 }) },
  { id: 't043', title: 'Pest Control', description: 'Pest infestation treatment. Pay $100.', effect: 'negative', category: 'penalty', execute: (p) => ({ message: `${p.username} pays $100 pest control`, moneyChange: -100 }) },
  { id: 't044', title: 'Mining Rights', description: 'You sold mining rights. Collect $400.', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} mining rights sale: +$400`, moneyChange: 400 }) },
  { id: 't045', title: 'Consulting Fee', description: 'You provided expert consulting. Collect $150.', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} consulting fee: +$150`, moneyChange: 150 }) },
  { id: 't046', title: 'Traffic Fine', description: 'Traffic violation. Pay $75.', effect: 'negative', category: 'penalty', execute: (p) => ({ message: `${p.username} pays $75 traffic fine`, moneyChange: -75 }) },
  { id: 't047', title: 'Crop Sale', description: 'Your crops sold at premium prices. Collect $175.', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} crop sale profit: +$175`, moneyChange: 175 }) },
  { id: 't048', title: 'Legal Fees', description: 'Legal consultation fees. Pay $200.', effect: 'negative', category: 'penalty', execute: (p) => ({ message: `${p.username} pays $200 legal fees`, moneyChange: -200 }) },
  { id: 't049', title: 'Archaeological Find', description: 'You funded an archaeological dig. It paid off! Collect $350.', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} archaeological find: +$350`, moneyChange: 350 }) },
  { id: 't050', title: 'Currency Exchange', description: 'Currency exchange rates favor you. Collect $125.', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} currency exchange: +$125`, moneyChange: 125 }) },
  { id: 't051', title: 'Hotel Inspection', description: 'Health inspector fines. Pay $100 per hotel.', effect: 'negative', category: 'building', execute: (p, g) => {
    const hotelCount = p.properties.filter((id: number) => {
      const prop = g.properties.find((gp: any) => gp.spaceId === id);
      return prop && prop.houses >= 4;
    }).length;
    return { message: `${p.username} pays $100 per hotel for inspection`, moneyChange: -100 * hotelCount };
  }},
  { id: 't052', title: 'Trade Fair', description: 'You won at the trade fair! Collect $200.', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} trade fair winner: +$200`, moneyChange: 200 }) },
  { id: 't053', title: 'Hospital Fees', description: 'Hospital visit. Pay $150.', effect: 'negative', category: 'penalty', execute: (p) => ({ message: `${p.username} pays $150 hospital fees`, moneyChange: -150 }) },
  { id: 't054', title: 'Patent Royalties', description: 'Your patent earns royalties. Collect $300.', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} patent royalties: +$300`, moneyChange: 300 }) },
  { id: 't055', title: 'Subscription Fees', description: 'Annual subscription fees. Pay $75.', effect: 'negative', category: 'penalty', execute: (p) => ({ message: `${p.username} pays $75 subscriptions`, moneyChange: -75 }) },
  { id: 't056', title: 'Pearl Diving', description: 'Found pearls in the Red Sea! Collect $250.', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} found pearls: +$250`, moneyChange: 250 }) },
  { id: 't057', title: 'Property Management', description: 'Property management fees. Pay $50 per property.', effect: 'negative', category: 'building', execute: (p) => ({ message: `${p.username} pays management fees`, moneyChange: -50 * p.properties.length }) },
  { id: 't058', title: 'Desert Safari', description: 'Your desert safari business booms! Collect $175.', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} safari profits: +$175`, moneyChange: 175 }) },
  { id: 't059', title: 'Divorce Settlement', description: 'Divorce settlement costs. Pay $250.', effect: 'negative', category: 'penalty', execute: (p) => ({ message: `${p.username} pays $250 divorce settlement`, moneyChange: -250 }) },
  { id: 't060', title: 'Tech IPO', description: 'Your tech startup goes public! Collect $500.', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} IPO windfall: +$500`, moneyChange: 500 }) },
  { id: 't061', title: 'Membership Dues', description: 'Club membership dues. Pay $100.', effect: 'negative', category: 'penalty', execute: (p) => ({ message: `${p.username} pays $100 membership dues`, moneyChange: -100 }) },
  { id: 't062', title: 'Solar Farm Income', description: 'Your solar farm generates income. Collect $225.', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} solar income: +$225`, moneyChange: 225 }) },
  { id: 't063', title: 'Insurance Premium', description: 'Insurance premium due. Pay $150.', effect: 'negative', category: 'penalty', execute: (p) => ({ message: `${p.username} pays $150 insurance`, moneyChange: -150 }) },
  { id: 't064', title: 'Fishing Rights', description: 'Sold fishing rights in the Nile. Collect $200.', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} fishing rights: +$200`, moneyChange: 200 }) },
  { id: 't065', title: 'Alimony', description: 'Alimony payments due. Pay $200.', effect: 'negative', category: 'penalty', execute: (p) => ({ message: `${p.username} pays $200 alimony`, moneyChange: -200 }) },
  { id: 't066', title: 'Crypto Windfall', description: 'Your crypto investment mooned! Collect $450.', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} crypto profits: +$450`, moneyChange: 450 }) },
  { id: 't067', title: 'Car Repairs', description: 'Car needs major repairs. Pay $125.', effect: 'negative', category: 'penalty', execute: (p) => ({ message: `${p.username} pays $125 car repairs`, moneyChange: -125 }) },
  { id: 't068', title: 'Designer Contract', description: 'You won a major design contract. Collect $275.', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} design contract: +$275`, moneyChange: 275 }) },
  { id: 't069', title: 'Home Security', description: 'Security system installation. Pay $100.', effect: 'negative', category: 'penalty', execute: (p) => ({ message: `${p.username} pays $100 security`, moneyChange: -100 }) },
  { id: 't070', title: 'Ancient Scrolls', description: 'Found ancient scrolls worth a fortune! Collect $400.', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} found ancient scrolls: +$400`, moneyChange: 400 }) },
  { id: 't071', title: 'Utility Bill', description: 'Monthly utility bills. Pay $100.', effect: 'negative', category: 'penalty', execute: (p) => ({ message: `${p.username} pays $100 utilities`, moneyChange: -100 }) },
  { id: 't072', title: 'Award Ceremony', description: 'You received a lifetime achievement award! Collect $300.', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} award prize: +$300`, moneyChange: 300 }) },
  { id: 't073', title: 'Dental Work', description: 'Emergency dental work. Pay $150.', effect: 'negative', category: 'penalty', execute: (p) => ({ message: `${p.username} pays $150 dental`, moneyChange: -150 }) },
  { id: 't074', title: 'Space Program', description: 'You invested in the space program. It paid off! Collect $500.', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} space program returns: +$500`, moneyChange: 500 }) },
  { id: 't075', title: 'Petrol Costs', description: 'Rising petrol costs. Pay $75.', effect: 'negative', category: 'penalty', execute: (p) => ({ message: `${p.username} pays $75 petrol`, moneyChange: -75 }) },
  { id: 't076', title: 'Rare Stamp', description: 'Found a rare stamp collection. Collect $200.', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} found rare stamps: +$200`, moneyChange: 200 }) },
  { id: 't077', title: 'Vandalism', description: 'Vandals damaged your property. Pay $100.', effect: 'negative', category: 'penalty', execute: (p) => ({ message: `${p.username} pays $100 vandalism repair`, moneyChange: -100 }) },
  { id: 't078', title: 'Fashion Week', description: 'Your fashion line is a hit! Collect $250.', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} fashion week success: +$250`, moneyChange: 250 }) },
  { id: 't079', title: 'Parking Tickets', description: 'Accumulated parking tickets. Pay $50.', effect: 'negative', category: 'penalty', execute: (p) => ({ message: `${p.username} pays $50 parking tickets`, moneyChange: -50 }) },
  { id: 't080', title: 'Coral Reef Conservation', description: 'Your conservation efforts earn a grant. Collect $225.', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} conservation grant: +$225`, moneyChange: 225 }) },
  { id: 't081', title: 'Coffee Empire', description: 'Your coffee shop chain expands! Collect $175.', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} coffee empire: +$175`, moneyChange: 175 }) },
  { id: 't082', title: 'Phone Bill', description: 'International phone bill. Pay $100.', effect: 'negative', category: 'penalty', execute: (p) => ({ message: `${p.username} pays $100 phone bill`, moneyChange: -100 }) },
  { id: 't083', title: 'Book Deal', description: 'Your book becomes a bestseller! Collect $350.', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} book deal: +$350`, moneyChange: 350 }) },
  { id: 't084', title: 'Garden Maintenance', description: 'Garden maintenance costs. Pay $75.', effect: 'negative', category: 'penalty', execute: (p) => ({ message: `${p.username} pays $75 garden maintenance`, moneyChange: -75 }) },
  { id: 't085', title: 'Music Festival', description: 'Your music festival was a massive success! Collect $300.', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} music festival: +$300`, moneyChange: 300 }) },
  { id: 't086', title: 'Property Assessment', description: 'Property reassessment fee. Pay $150.', effect: 'negative', category: 'penalty', execute: (p) => ({ message: `${p.username} pays $150 assessment`, moneyChange: -150 }) },
  { id: 't087', title: 'Rental Income', description: 'Extra rental income from tenants. Collect $200.', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} rental income: +$200`, moneyChange: 200 }) },
  { id: 't088', title: 'Security Deposit', description: 'Lost security deposit. Pay $100.', effect: 'negative', category: 'penalty', execute: (p) => ({ message: `${p.username} lost deposit: -$100`, moneyChange: -100 }) },
  { id: 't089', title: 'Food Empire', description: 'Your restaurant empire grows! Collect $250.', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} food empire: +$250`, moneyChange: 250 }) },
  { id: 't090', title: 'Cleaning Fees', description: 'Deep cleaning fees. Pay $75.', effect: 'negative', category: 'penalty', execute: (p) => ({ message: `${p.username} pays $75 cleaning`, moneyChange: -75 }) },
  { id: 't091', title: 'Marathon Sponsorship', description: 'Your sponsored athlete wins! Collect $200.', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} sponsorship win: +$200`, moneyChange: 200 }) },
  { id: 't092', title: 'Bank Charges', description: 'Bank service charges. Pay $50.', effect: 'negative', category: 'penalty', execute: (p) => ({ message: `${p.username} pays $50 bank charges`, moneyChange: -50 }) },
  { id: 't093', title: 'Spa Resort', description: 'Your spa resort attracts celebrities! Collect $300.', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} spa resort: +$300`, moneyChange: 300 }) },
  { id: 't094', title: 'Theft Loss', description: 'Theft loss. Pay $200.', effect: 'negative', category: 'penalty', execute: (p) => ({ message: `${p.username} loses $200 to theft`, moneyChange: -200 }) },
  { id: 't095', title: 'E-commerce Venture', description: 'Your online store is a success! Collect $275.', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} e-commerce: +$275`, moneyChange: 275 }) },
  { id: 't096', title: 'Subscription Cancel', description: 'Cancellation fees. Pay $50.', effect: 'negative', category: 'penalty', execute: (p) => ({ message: `${p.username} pays $50 cancellation`, moneyChange: -50 }) },
  { id: 't097', title: 'Golf Course', description: 'Your golf course membership drive pays off! Collect $225.', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} golf course: +$225`, moneyChange: 225 }) },
  { id: 't098', title: 'Late Fees', description: 'Late payment fees. Pay $100.', effect: 'negative', category: 'penalty', execute: (p) => ({ message: `${p.username} pays $100 late fees`, moneyChange: -100 }) },
  { id: 't099', title: 'Royal Treasury', description: 'The Royal Treasury grants you funds! Collect $600.', effect: 'positive', category: 'rare', execute: (p) => ({ message: `${p.username} royal treasury: +$600`, moneyChange: 600 }) },
  { id: 't100', title: 'Curse of the Pharaoh', description: 'The Pharaohs curse strikes! Lose $400.', effect: 'negative', category: 'rare', execute: (p) => ({ message: `${p.username} cursed by pharaohs: -$400`, moneyChange: -400 }) },
  { id: 't101', title: 'Nile Cruise', description: 'Your Nile cruise business flourishes! Collect $250.', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} nile cruise: +$250`, moneyChange: 250 }) },
  { id: 't102', title: 'Obelisk Discovery', description: 'Discovered an obelisk worth $300.', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} found obelisk: +$300`, moneyChange: 300 }) },
  { id: 't103', title: 'Sandstorm Insurance', description: 'Sandstorm insurance pays out. Collect $200.', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} sandstorm claim: +$200`, moneyChange: 200 }) },
  { id: 't104', title: 'Mummy Discovery', description: 'Found a well-preserved mummy. Museum pays $350!', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} mummy discovery: +$350`, moneyChange: 350 }) },
  { id: 't105', title: 'Hieroglyph Translation', description: 'You translated ancient hieroglyphs. Grant of $250.', effect: 'positive', category: 'wealth', execute: (p) => ({ message: `${p.username} hieroglyph grant: +$250`, moneyChange: 250 }) },
  { id: 't106', title: 'Get Out of Jail Free', description: 'You received a Get Out of Jail Free card from the Pharaoh!', effect: 'positive', category: 'rare', execute: (p) => { p.jailFreeCards = (p.jailFreeCards || 0) + 1; return { message: `${p.username} received a Get Out of Jail Free card!`, moneyChange: 0 }; } },
];

export function drawTreasure(excludeIds: string[] = []): TreasureCard {
  const available = TREASURES.filter(t => !excludeIds.includes(t.id));
  return available[Math.floor(Math.random() * available.length)];
}

export function getTreasureById(id: string): TreasureCard | undefined {
  return TREASURES.find(t => t.id === id);
}

export { TREASURES };
