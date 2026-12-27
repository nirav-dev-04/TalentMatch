export interface IndianCityEntry {
  city: string;
  state: string;
  aliases?: string[];
}

export const INDIAN_CITIES: IndianCityEntry[] = [
  // Gujarat
  { city: 'Ahmedabad', state: 'Gujarat', aliases: ['Amdavad'] },
  { city: 'Gandhinagar', state: 'Gujarat' },
  { city: 'Surat', state: 'Gujarat' },
  { city: 'Vadodara', state: 'Gujarat', aliases: ['Baroda'] },
  { city: 'Rajkot', state: 'Gujarat' },
  { city: 'Anand', state: 'Gujarat' },
  { city: 'Amreli', state: 'Gujarat' },
  { city: 'Bhavnagar', state: 'Gujarat' },
  { city: 'Jamnagar', state: 'Gujarat' },
  { city: 'Junagadh', state: 'Gujarat' },
  { city: 'Bharuch', state: 'Gujarat', aliases: ['Broach'] },
  { city: 'Mehsana', state: 'Gujarat', aliases: ['Mahesana'] },
  { city: 'Navsari', state: 'Gujarat' },
  { city: 'Valsad', state: 'Gujarat', aliases: ['Bulsar'] },
  { city: 'Vapi', state: 'Gujarat' },
  { city: 'Morbi', state: 'Gujarat' },
  { city: 'Nadiad', state: 'Gujarat' },
  { city: 'Porbandar', state: 'Gujarat' },
  { city: 'Bhuj', state: 'Gujarat' },

  // Major Indian Tech & Metro Hubs
  { city: 'Bengaluru', state: 'Karnataka', aliases: ['Bangalore', 'BLR'] },
  { city: 'Hyderabad', state: 'Telangana', aliases: ['HYD'] },
  { city: 'Pune', state: 'Maharashtra', aliases: ['Poona'] },
  { city: 'Mumbai', state: 'Maharashtra', aliases: ['Bombay', 'Navi Mumbai'] },
  { city: 'Chennai', state: 'Tamil Nadu', aliases: ['Madras'] },
  { city: 'Gurugram', state: 'Haryana', aliases: ['Gurgaon'] },
  { city: 'Noida', state: 'Uttar Pradesh', aliases: ['Greater Noida'] },
  { city: 'New Delhi', state: 'Delhi', aliases: ['Delhi', 'NCR'] },
  { city: 'Kolkata', state: 'West Bengal', aliases: ['Calcutta'] },
  { city: 'Jaipur', state: 'Rajasthan' },
  { city: 'Ajmer', state: 'Rajasthan' },
  { city: 'Udaipur', state: 'Rajasthan' },
  { city: 'Kochi', state: 'Kerala', aliases: ['Cochin'] },
  { city: 'Thiruvananthapuram', state: 'Kerala', aliases: ['Trivandrum'] },
  { city: 'Indore', state: 'Madhya Pradesh' },
  { city: 'Bhopal', state: 'Madhya Pradesh' },
  { city: 'Chandigarh', state: 'Chandigarh' },
  { city: 'Coimbatore', state: 'Tamil Nadu' },
  { city: 'Nagpur', state: 'Maharashtra' },
  { city: 'Chhatrapati Sambhajinagar', state: 'Maharashtra', aliases: ['Aurangabad'] },
  { city: 'Nashik', state: 'Maharashtra' },
  { city: 'Visakhapatnam', state: 'Andhra Pradesh', aliases: ['Vizag'] },
  { city: 'Bhubaneswar', state: 'Odisha' },
  { city: 'Lucknow', state: 'Uttar Pradesh' },
  { city: 'Patna', state: 'Bihar' },
  { city: 'Guwahati', state: 'Assam' },
];
