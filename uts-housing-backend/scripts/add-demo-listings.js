// Adds 10 published demo listings to one landlord account, for demonstrating search and filters.
// The listings are marked as demo data and can be removed again with --remove.
//
// Usage (run against the database in DATABASE_URL):
//   npm run demo-listings -- landlord@example.com            add (or replace) the demo listings
//   npm run demo-listings -- landlord@example.com --remove   remove them
//
// The landlord account is also marked as verified, because only verified landlords' listings
// are meant to be public. Photos are freely licensed sample photos from Wikimedia Commons
// (see demo-listings/CREDITS.md); each listing credits its photos in its description.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { prisma } from '../src/db.js';
import { saveBuffer, removeStored } from '../src/services/storage.js';

const MARK = 'DEMO_LISTING (added by scripts/add-demo-listings.js)';
const PHOTO_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'demo-listings');
const DAY = 86400000;
const inDays = (n) => new Date(new Date().setHours(0, 0, 0, 0) + n * DAY);
const NOTE = 'Demo listing for the FYP presentation: the photos are sample photos and the room is not real.';
const CREDITS = JSON.parse(fs.readFileSync(path.join(PHOTO_DIR, 'credits.json'), 'utf8'));
const credit = (names) => `Photos: ${[...new Set(names)].map((n) => `${CREDITS[n].author} (${CREDITS[n].license})`).join('; ')}, Wikimedia Commons.`;

const LISTINGS = [
  { title: 'Budget Single Room near UTS Gate', roomType: 'Single Room', rent: 280, deposit: 280, distanceKm: 0.6, furnished: true, gender: 'ANY', from: 0,
    area: 'Jalan Lanang', address: 'Lorong Lanang 3, Jalan Lanang, 96000 Sibu, Sarawak',
    text: 'Small single room a short walk from the UTS gate. Shared kitchen and bathroom with two other students.',
    rules: 'No smoking indoors. Quiet after 11 pm.', facilities: ['High-Speed Wi-Fi', 'Study Desk', 'Water Heater'], photos: ['r1', 'k1'] },
  { title: 'Master Room with Attached Bathroom', roomType: 'Master Room', rent: 650, deposit: 1300, distanceKm: 1.5, furnished: true, gender: 'FEMALE_ONLY', from: 0,
    area: 'Taman Universiti', address: 'Jalan Taman Universiti 2, 96000 Sibu, Sarawak',
    text: 'Spacious master room with its own bathroom in a secure terrace house shared with female students.',
    rules: 'Female tenants only. No overnight guests.', facilities: ['High-Speed Wi-Fi', 'Air Conditioning', 'Attached Bathroom', 'Washing Machine', '24h Security'], photos: ['r2', 'l1', 'e1'] },
  { title: 'Shared Room for Two (Male Students)', roomType: 'Shared Room', rent: 180, deposit: 0, distanceKm: 0.9, furnished: true, gender: 'MALE_ONLY', from: 0,
    area: 'Jalan Lanang', address: 'Lorong Lanang 7, Jalan Lanang, 96000 Sibu, Sarawak',
    text: 'Cheapest option: share a large room with one other male student. Utilities included, no deposit.',
    rules: 'Male tenants only. Keep shared areas clean.', facilities: ['High-Speed Wi-Fi', 'Utilities Included', 'Cooking Allowed'], photos: ['r3', 'k1'] },
  { title: 'Whole Studio in Sibu Jaya', roomType: 'Whole Studio', rent: 750, deposit: 1500, distanceKm: 7.5, furnished: true, gender: 'ANY', from: 60,
    area: 'Sibu Jaya', address: 'Jalan Sibu Jaya 5, 96000 Sibu, Sarawak',
    text: 'Private studio with its own bathroom, kitchenette and balcony. Best for students with a car or motorcycle.',
    rules: 'Pets not allowed.', facilities: ['High-Speed Wi-Fi', 'Air Conditioning', 'Private Bathroom', 'Microwave', 'Parking Lot', 'Balcony'], photos: ['r8', 'e2'] },
  { title: 'Whole Apartment, 3 Rooms for a Group', roomType: 'Whole Apartment', rent: 1200, deposit: 2400, distanceKm: 3.2, furnished: false, gender: 'ANY', from: 30,
    area: 'Jalan Pahlawan', address: 'Jalan Pahlawan, 96000 Sibu, Sarawak',
    text: 'Unfurnished three-bedroom apartment for a group of friends. Rent is for the whole unit.',
    rules: 'Minimum six-month tenancy.', facilities: ['Parking Lot', 'Washing Machine', 'Water Heater', 'Balcony', 'Cooking Allowed'], photos: ['l2', 'k1', 'e3'] },
  { title: 'Unfurnished Single Room, Low Rent', roomType: 'Single Room', rent: 220, deposit: 200, distanceKm: 4.8, furnished: false, gender: 'MALE_ONLY', from: 0,
    area: 'Kampung Nangka', address: 'Jalan Kampung Nangka, 96000 Sibu, Sarawak',
    text: 'Basic unfurnished room in a family house. Bring your own mattress and furniture.',
    rules: 'Male tenants only.', facilities: ['Parking Lot', 'Cooking Allowed'], photos: ['r4'] },
  { title: 'Quiet Master Room for Study', roomType: 'Master Room', rent: 520, deposit: 520, distanceKm: 2.4, furnished: true, gender: 'ANY', from: 90,
    area: 'Jalan Wong King Huo', address: 'Jalan Wong King Huo, 96000 Sibu, Sarawak',
    text: 'Quiet master room with a large desk, suitable for final-year students. Available next semester.',
    rules: 'Quiet hours from 10 pm.', facilities: ['High-Speed Wi-Fi', 'Air Conditioning', 'Water Dispenser', 'Study Desk', 'Gym Access'], photos: ['r5', 'l1'] },
  { title: 'Female Single Room, Utilities Included', roomType: 'Single Room', rent: 400, deposit: 400, distanceKm: 1.1, furnished: true, gender: 'FEMALE_ONLY', from: 0,
    area: 'Taman Universiti', address: 'Jalan Taman Universiti 6, 96000 Sibu, Sarawak',
    text: 'Bright single room in a female-only house. Electricity, water and Wi-Fi are included in the rent.',
    rules: 'Female tenants only. No smoking.', facilities: ['Utilities Included', 'High-Speed Wi-Fi', 'Air Conditioning', '24h Security', 'Washing Machine'], photos: ['r6', 'e1'] },
  { title: 'Shared Room with Twin Beds', roomType: 'Shared Room', rent: 250, deposit: 250, distanceKm: 2.0, furnished: true, gender: 'ANY', from: 0,
    area: 'Brooke Drive', address: 'Brooke Drive, 96000 Sibu, Sarawak',
    text: 'Twin room shared by two students, each with their own bed and shelf.',
    rules: 'Guests until 10 pm.', facilities: ['High-Speed Wi-Fi', 'Study Desk', 'Water Heater'], photos: ['r7'] },
  { title: 'Premium Master Room with Gym Access', roomType: 'Master Room', rent: 900, deposit: 900, distanceKm: 5.5, furnished: true, gender: 'ANY', from: 14,
    area: 'Jalan Ulu Sungai Merah', address: 'Jalan Ulu Sungai Merah, 96000 Sibu, Sarawak',
    text: 'Master room with a private bathroom in a condominium with a gym, covered parking and 24-hour security.',
    rules: 'No pets.', facilities: ['Air Conditioning', 'Gym Access', 'Private Bathroom', 'Parking Lot', '24h Security', 'High-Speed Wi-Fi'], photos: ['p10', 'e3'] },
];

const [emailArg, flag] = process.argv.slice(2);
if (!emailArg) {
  console.error('Usage: npm run demo-listings -- landlord@example.com [--remove]');
  process.exit(1);
}
const email = emailArg.trim().toLowerCase();
const owner = await prisma.user.findUnique({ where: { email } });
if (!owner || owner.role !== 'LANDLORD') {
  console.error(`No landlord account with the e-mail ${email}.`);
  process.exit(1);
}

async function removeDemo() {
  const old = await prisma.listing.findMany({ where: { ownerId: owner.id, legalNote: MARK }, include: { photos: true } });
  const keys = old.flatMap((l) => l.photos.map((p) => p.objectKey));
  await prisma.listing.deleteMany({ where: { id: { in: old.map((l) => l.id) } } });
  if (keys.length) await removeStored('public', keys);
  return old.length;
}

const removed = await removeDemo();
if (flag === '--remove') {
  console.log(`Removed ${removed} demo listings from ${email}.`);
  await prisma.$disconnect();
  process.exit(0);
}

const campus = await prisma.campus.findFirst({ orderBy: { name: 'asc' } });
if (!campus) throw new Error('No campus in the database.');
const amenities = Object.fromEntries((await prisma.amenity.findMany()).map((a) => [a.name, a.id]));
const now = new Date();
if (!owner.landlordVerifiedAt) await prisma.user.update({ where: { id: owner.id }, data: { landlordVerifiedAt: now } });

for (const [i, d] of LISTINGS.entries()) {
  const listing = await prisma.listing.create({
    data: {
      ownerId: owner.id,
      campusId: campus.id,
      title: d.title,
      description: `${d.text}\n\n${NOTE} ${credit(d.photos)}`,
      roomType: d.roomType,
      rent: d.rent,
      deposit: d.deposit,
      distanceKm: d.distanceKm,
      address: d.address,
      approximateArea: d.area,
      furnished: d.furnished,
      houseRules: d.rules,
      genderRestriction: d.gender,
      availableFrom: inDays(d.from),
      status: 'PUBLISHED',
      legalStatus: 'APPROVED',
      legalNote: MARK,
      legalReviewedAt: now,
      lastConfirmedAt: now,
      publishedAt: new Date(now.getTime() - i * 3600000), // spread out so "Newest" has an order
      amenities: { create: d.facilities.filter((f) => amenities[f]).map((f) => ({ amenityId: amenities[f] })) },
    },
  });
  for (const [n, name] of d.photos.entries()) {
    const key = `demo-${crypto.randomUUID()}.jpg`;
    await saveBuffer('public', key, fs.readFileSync(path.join(PHOTO_DIR, `${name}.jpg`)), 'image/jpeg');
    await prisma.listingPhoto.create({ data: { listingId: listing.id, objectKey: key, sortOrder: n } });
  }
}
console.log(`${removed ? `Replaced ${removed} old demo listings. ` : ''}Added ${LISTINGS.length} published demo listings to ${email}.`);
await prisma.$disconnect();
