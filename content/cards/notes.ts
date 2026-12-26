/** Posts that are only words. The title is the post; the text adds one thing. Each was checked against its source. */
import type { Topic } from '../../src/lib/topics.ts';
import { cards } from './make.ts';
type Note = [id: string, tags: string, title: string, text: string, learned: string, source: string];
const notes = (topic: Topic, rows: Note[]) => cards(topic, rows.map(([id, tags, title, text, learned, source]) => ['w-' + id, tags, title, text, learned, { type: 'text' }, source]));
export default [
  ...notes('ai', [
    ['transformer', 'language-models', 'The idea behind today’s chatbots came from a 2017 paper about translating languages.', 'Eight people at Google wrote it. They called the design a transformer, which is what the T in GPT stands for.', 'The transformer, the design behind today’s chatbots, came from a 2017 paper on machine translation.', 'Attention Is All You Need'],
    ['chatgpt', 'language-models ai-world', 'ChatGPT got its first million users in five days. It reached 100 million in two months.', 'Nothing on the internet had grown that fast. Threads beat it the next year.', 'ChatGPT reached 100 million users two months after launch.', 'ChatGPT'],
    ['robot', 'robotics', 'The word “robot” comes from a 1920 play. In it, the robots wipe out humanity.', 'The play is Czech, and “robota” means forced labour. So the word and the worry arrived together.', '“Robot” comes from a 1920 Czech play, from a word meaning forced labour.', 'R.U.R.'],
    ['eliza', 'language-models ai-world', 'In the 1960s, the inventor of a chatbot was reportedly asked to leave the room by his own secretary, so she could talk to it alone.', 'It was called ELIZA. It mostly turned what you typed back into a question.', 'People were already confiding in a chatbot, ELIZA, in the 1960s.', 'ELIZA'],
    ['alphafold', 'ai-science', 'Over 60 years, scientists worked out the shapes of about 170,000 proteins. By 2022, AI had predicted about 200 million.', 'The AI is AlphaFold. Two of the people behind it shared the 2024 Nobel Prize in Chemistry.', 'AlphaFold has predicted the shapes of about 200 million proteins.', 'AlphaFold'],
    ['moravec', 'robotics', 'Computers got good at chess long before they could walk across a messy room.', 'What feels hard to us can be easy for a machine, and what a one-year-old does without thinking can be the hard part. It’s called Moravec’s paradox.', 'Moravec’s paradox: what’s easy for a toddler is often hard for a machine.', 'Moravec%27s paradox'],
    ['captcha', 'ai-world', 'Those “prove you’re human” tests also helped turn old books into digital text.', 'Google used people’s answers to read scanned pages from Google Books and old copies of The New York Times.', 'Answers to CAPTCHA tests helped turn scanned books and newspapers into text.', 'CAPTCHA'],
    ['imagenet', 'image-video-ai', 'AI learned to see from 14 million photos that people had labelled by hand.', 'The collection is ImageNet. When a neural network did far better on it than anything before, in 2012, the modern AI boom got going.', 'ImageNet’s 14 million hand-labelled photos helped start the modern AI boom in 2012.', 'ImageNet'],
  ]),
  ...notes('cities', [
    ['chicago', 'city-stories infrastructure', 'In the 1850s and 60s, Chicago jacked up its buildings to lift the city out of the mud.', 'Crews turned hundreds of screws together, a little at a time. Whole brick buildings rose without cracking.', 'Chicago lifted its buildings on jackscrews in the 1850s and 60s to get out of the mud.', 'Raising of Chicago'],
    ['stink', 'infrastructure city-stories', 'London’s sewers got built because of one very smelly summer.', 'It was 1858, it was hot, and the Thames was full of sewage. They called it the Great Stink.', 'The Great Stink of 1858 pushed London into building its sewers.', 'Great Stink'],
    ['shinjuku', 'transit', 'Tokyo’s Shinjuku Station has more than 200 exits.', 'About 3.6 million people went through it on an average day in 2018. No other station is as busy.', 'Shinjuku in Tokyo, the world’s busiest station, has over 200 exits.', 'Shinjuku Station'],
    ['escalator', 'streets transit', 'Part of Hong Kong’s commute is an 800-metre chain of outdoor escalators.', 'They run downhill until 10 in the morning, then switch and run uphill until midnight.', 'Hong Kong has an 800 m chain of escalators that changes direction at 10 am.', 'Central–Mid-Levels escalator'],
    ['eixample', 'streets city-stories', 'Barcelona’s city blocks have their corners cut off on purpose.', 'It opens up every crossing, so there’s more light, more air, and you can see who’s coming. The plan is from the 1800s.', 'Barcelona’s cut-off corners let light and air into every crossing.', 'Eixample'],
    ['singapore', 'infrastructure', 'Singapore has grown its own land by 22% since 1965.', 'It keeps filling in the sea along its edges, and it plans to add more.', 'Singapore has made itself 22% bigger since 1965 by filling in sea.', 'Land reclamation in Singapore'],
    ['dutchbikes', 'streets', 'The Netherlands has more bikes than people old enough to ride them.', 'More than one in four trips there is by bike. In the city of Zwolle, it’s close to half.', 'More than a quarter of all trips in the Netherlands are by bike.', 'Cycling in the Netherlands'],
    ['otis', 'city-stories infrastructure', 'Tall buildings needed someone to make lifts safe first.', 'In 1852 Elisha Otis invented a brake that grabs the lift if the rope snaps. He showed it off in New York the next year, and the business took off.', 'Otis’s 1852 safety brake made people willing to trust lifts.', 'Otis Worldwide'],
    ['manhattan', 'city-stories streets', 'Manhattan’s street grid was planned in 1811, for land that was mostly still countryside.', 'Hundreds of buildings were in the way and had to move.', 'Manhattan’s grid was drawn in 1811, before most of the city was there.', 'Commissioners%27 Plan of 1811'],
  ]),
  ...notes('fitness', [
    ['steps', 'cardio', '10,000 steps a day didn’t start as a study’s finding. It started with a Japanese step counter.', 'It was called the manpokei, which means “ten-thousand step meter”. Walking more is still good for you.', 'The 10,000-step goal comes from a Japanese pedometer, not from a study.', 'Pedometer'],
    ['doms', 'recovery training', 'Being sore two days after training isn’t lactic acid.', 'That clears long before. The likely cause is tiny damage from movements your muscles aren’t used to. It peaks after one to three days.', 'Soreness after training comes from tiny muscle damage, not lactic acid.', 'Delayed onset muscle soreness'],
    ['nerves', 'training', 'The first strength you gain at the gym comes mostly from your nerves, not bigger muscles.', 'Your brain gets better at switching on the muscle you already have. Size comes later.', 'Early strength gains come mostly from your nervous system.', 'Strength training'],
    ['marathon', 'cardio', 'A marathon is 42.195 km because of where the 1908 Olympics put the royal box.', 'The race started at Windsor Castle and finished in front of it. That odd distance later became the rule.', 'The marathon’s odd length comes from the 1908 London Olympics course.', 'Marathon'],
    ['bannister', 'cardio', 'The first four-minute mile record lasted 46 days.', 'Roger Bannister ran 3:59.4 in May 1954. In June, John Landy went faster.', 'Roger Bannister’s record, the first mile under four minutes, lasted 46 days.', 'Roger Bannister'],
    ['creatine', 'food training', 'Your body already makes creatine. The powder just tops it up.', 'It helps muscles remake their quick energy for short, hard efforts. It’s named after the Greek word for meat.', 'Creatine helps muscles remake their quick energy, and your body makes some itself.', 'Creatine'],
  ]),
  ...notes('space', [
    ['saturn', 'planets', 'Saturn is less dense than water.', 'It’s about 30% less dense, the only planet like that in our solar system. If you had a big enough bath, it would float.', 'Saturn is the only planet in our solar system that’s less dense than water.', 'Saturn'],
  ]),
  ...notes('engineering', [
    ['concorde', 'flight', 'Concorde got up to 30 cm longer every time it flew.', 'At twice the speed of sound the body heated up and stretched. A gap opened in the cockpit that was big enough to push a cap into.', 'Concorde stretched by up to 30 cm in flight because it got so hot.', 'Concorde'],
    ['humber', 'buildings', 'The towers of the Humber Bridge are 36 mm further apart at the top than at the bottom.', 'Both stand perfectly straight. The Earth curves between them.', 'The Humber Bridge’s towers are 36 mm further apart at the top because the Earth is curved.', 'Humber Bridge'],
    ['channel', 'buildings machines', 'The Channel Tunnel has 37.9 km under the sea, more than any other tunnel.', 'It runs about 45 metres below the seabed on average. Two tunnels are longer in total, in Switzerland and Japan.', 'The Channel Tunnel has the longest undersea stretch of any tunnel: 37.9 km.', 'Channel Tunnel'],
    ['threegorges', 'energy buildings', 'China’s Three Gorges Dam holds so much water that it could make the day longer.', 'By about 0.06 microseconds. You won’t notice.', 'Filling the Three Gorges Dam lengthens the day by about 0.06 microseconds.', 'Three Gorges Dam'],
  ]),
  ...notes('history', [
    ['dancing', 'medieval', 'In 1518, people in Strasbourg started dancing in the street and couldn’t stop.', 'It began with one woman. By August there were somewhere between 50 and 400 of them. Nobody knows for sure why.', 'In 1518, up to 400 people in Strasbourg danced for weeks, and nobody’s sure why.', 'Dancing plague of 1518'],
    ['hagia', 'medieval buildings', 'The Hagia Sophia was finished in the year 537, after about five years of work.', 'It was the largest indoor space in the world. It’s still standing in Istanbul, and still in use.', 'The Hagia Sophia in Istanbul was built in about five years and finished in 537.', 'Hagia Sophia'],
  ]),
  ...notes('nature', [
    ['greenland', 'ocean', 'A Greenland shark isn’t old enough to have babies until it’s about 150.', 'And it carries them for somewhere between 8 and 18 years.', 'Greenland sharks can’t have young until they’re about 150 years old.', 'Greenland shark'],
    ['pando', 'plants', 'This forest in Utah is one tree.', 'It’s called Pando: about 47,000 trunks, all genetically the same, all growing from one set of roots.', 'Pando, a forest of 47,000 trunks in Utah, is a single tree.', 'Pando (tree)'],
  ]),
  ...notes('mind', [
    ['energy', 'brain', 'Your brain is about 2% of your weight and uses up to 20% of your energy.', 'More than any other organ.', 'Your brain uses up to 20% of your body’s energy.', 'Human brain'],
  ]),
  ...notes('world', [
    ['png', 'culture', 'One country has about 840 languages: Papua New Guinea.', 'No other country has as many, and its population is a small fraction of India’s or Indonesia’s.', 'Papua New Guinea has about 840 languages, more than any other country.', 'Papua New Guinea'],
    ['netherlands', 'geography', 'About a quarter of the Netherlands is below sea level.', 'Roughly one in five people there lives on it. Much of that land was taken back from water.', 'About 26% of the Netherlands is below sea level.', 'Netherlands'],
  ]),
];
