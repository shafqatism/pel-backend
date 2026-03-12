import axios from 'axios';
import * as dotenv from 'dotenv';
import * as fs from 'fs';
dotenv.config();

const FRONTEND_CSV = './pel-tanstack-frontend-main/test-fleet.csv';

async function run() {
  const loginRes = await axios.post('http://localhost:4000/api/auth/login', {
    email: 'admin@pelexploration.com.pk',
    password: 'admin123'
  });
  const token = loginRes.data.token;
  console.log('Got token');

  const dtos = [
    {
      registrationNumber: "VAR-999",
      vehicleName: "Test Truck 1",
      make: "Toyota",
      model: "Hilux",
      year: 2022,
      type: "pickup",
      fuelType: "diesel",
      ownershipStatus: "company_owned",
      status: "active",
      currentOdometerKm: 12000
    },
    {
      registrationNumber: "VAR-888",
      vehicleName: "Test Sedan 1",
      make: "Honda",
      model: "Civic",
      year: 2023,
      type: "sedan",
      fuelType: "petrol",
      ownershipStatus: "rented",
      status: "active",
      currentOdometerKm: 5000
    }
  ];

  try {
    const importRes = await axios.post('http://localhost:4000/api/fleet/vehicles/bulk', dtos, {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log('Bulk Import Result:', importRes.data);
    
    const listRes = await axios.get('http://localhost:4000/api/fleet/vehicles', {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log('Found Vehicles Count:', listRes.data.total);
    const testTruck = listRes.data.data.find((v: any) => v.registrationNumber === 'VAR-999');
    if (testTruck) {
      console.log('Successfully found Test Truck 1 in DB!');
    }
  } catch (err: any) {
    console.error('Error:', err.response?.data || err.message);
  }
}

run();
