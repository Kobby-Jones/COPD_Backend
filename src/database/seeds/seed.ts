import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AppModule } from '../../app.module';
import { User } from '../../modules/users/entities/user.entity';
import { Patient } from '../../modules/patients/entities/patient.entity';
import { UsersService } from '../../modules/users/users.service';
import { RiskLevel, Sex, SmokingStatus } from '../../common/enums';

async function seed() {
  const app = await NestFactory.createApplicationContext(AppModule);
  const configService = app.get(ConfigService);
  const usersService = app.get(UsersService);
  const userRepo: Repository<User> = app.get(getRepositoryToken(User));
  const patientRepo: Repository<Patient> = app.get(getRepositoryToken(Patient));

  // ── Demo clinician account ────────────────────────────────────────────
  const adminEmail = configService.get<string>('seed.adminEmail');
  const adminPassword = configService.get<string>('seed.adminPassword');

  const existingUser = await userRepo.findOne({ where: { email: adminEmail } });
  if (!existingUser) {
    await usersService.create({
      name: 'Dr. Sarah Mitchell',
      email: adminEmail,
      password: adminPassword,
      role: 'Pulmonologist',
      department: 'Respiratory Medicine',
      licenseNumber: 'MD-2019-04821',
    });
    console.log(`✅ Created demo user: ${adminEmail} / ${adminPassword}`);
  } else {
    console.log(`ℹ️  Demo user already exists: ${adminEmail}`);
  }

  // ── Demo patients (mirrors the frontend's mockData.ts) ──────────────────
  const demoPatients: Partial<Patient>[] = [
    {
      id: 'PT-2026-0847', name: 'Robert Chen', age: 62, sex: Sex.MALE, bmi: 27.4,
      smokingStatus: SmokingStatus.CURRENT, packYears: 35, biomassExposure: true, occupationalDust: true,
      dyspnoeaGrade: 2, chronicCough: true, sputumProduction: false, wheezingHistory: true,
      cardiovascularDisease: true, diabetesMellitus: false, priorRespiratoryInfection: true,
      fev1Predicted: 68, latestRiskLevel: RiskLevel.HIGH, latestRiskScore: 76,
      lastAssessment: new Date('2026-05-11T10:24:00Z'), department: 'Respiratory Medicine',
      referringDoctor: 'Dr. Sarah Mitchell',
    },
    {
      id: 'PT-2026-0831', name: "Margaret O'Brien", age: 71, sex: Sex.FEMALE, bmi: 22.1,
      smokingStatus: SmokingStatus.FORMER, packYears: 52, biomassExposure: false, occupationalDust: false,
      dyspnoeaGrade: 3, chronicCough: true, sputumProduction: true, wheezingHistory: true,
      cardiovascularDisease: true, diabetesMellitus: true, priorRespiratoryInfection: true,
      fev1Predicted: 52, latestRiskLevel: RiskLevel.CRITICAL, latestRiskScore: 88,
      lastAssessment: new Date('2026-05-11T09:11:00Z'), department: 'Geriatrics',
      referringDoctor: 'Dr. James Park',
    },
    {
      id: 'PT-2026-0820', name: 'James Whitfield', age: 55, sex: Sex.MALE, bmi: 29.8,
      smokingStatus: SmokingStatus.CURRENT, packYears: 20, biomassExposure: false, occupationalDust: true,
      dyspnoeaGrade: 1, chronicCough: true, sputumProduction: false, wheezingHistory: false,
      cardiovascularDisease: false, diabetesMellitus: false, priorRespiratoryInfection: false,
      fev1Predicted: 78, latestRiskLevel: RiskLevel.MODERATE, latestRiskScore: 52,
      lastAssessment: new Date('2026-05-11T08:47:00Z'), department: 'Respiratory Medicine',
      referringDoctor: 'Dr. Sarah Mitchell',
    },
    {
      id: 'PT-2026-0815', name: 'Priya Sharma', age: 48, sex: Sex.FEMALE, bmi: 23.5,
      smokingStatus: SmokingStatus.NEVER, packYears: 0, biomassExposure: true, occupationalDust: false,
      dyspnoeaGrade: 0, chronicCough: false, sputumProduction: false, wheezingHistory: false,
      cardiovascularDisease: false, diabetesMellitus: false, priorRespiratoryInfection: false,
      fev1Predicted: 94, latestRiskLevel: RiskLevel.LOW, latestRiskScore: 18,
      lastAssessment: new Date('2026-05-10T14:20:00Z'), department: 'General Practice',
      referringDoctor: 'Dr. Lisa Torres',
    },
    {
      id: 'PT-2026-0808', name: 'David Kowalski', age: 67, sex: Sex.MALE, bmi: 26.1,
      smokingStatus: SmokingStatus.FORMER, packYears: 28, biomassExposure: false, occupationalDust: true,
      dyspnoeaGrade: 2, chronicCough: true, sputumProduction: true, wheezingHistory: true,
      cardiovascularDisease: true, diabetesMellitus: false, priorRespiratoryInfection: false,
      fev1Predicted: 65, latestRiskLevel: RiskLevel.HIGH, latestRiskScore: 71,
      lastAssessment: new Date('2026-05-10T11:30:00Z'), department: 'Respiratory Medicine',
      referringDoctor: 'Dr. Sarah Mitchell',
    },
    {
      id: 'PT-2026-0795', name: 'Helen Nguyen', age: 59, sex: Sex.FEMALE, bmi: 24.8,
      smokingStatus: SmokingStatus.CURRENT, packYears: 25, biomassExposure: true, occupationalDust: false,
      dyspnoeaGrade: 2, chronicCough: true, sputumProduction: false, wheezingHistory: true,
      cardiovascularDisease: false, diabetesMellitus: true, priorRespiratoryInfection: true,
      fev1Predicted: 71, latestRiskLevel: RiskLevel.HIGH, latestRiskScore: 74,
      lastAssessment: new Date('2026-05-09T15:45:00Z'), department: 'Respiratory Medicine',
      referringDoctor: 'Dr. Sarah Mitchell',
    },
    {
      id: 'PT-2026-0782', name: 'Thomas Adebayo', age: 44, sex: Sex.MALE, bmi: 21.9,
      smokingStatus: SmokingStatus.NEVER, packYears: 0, biomassExposure: false, occupationalDust: false,
      dyspnoeaGrade: 0, chronicCough: false, sputumProduction: false, wheezingHistory: false,
      cardiovascularDisease: false, diabetesMellitus: false, priorRespiratoryInfection: false,
      fev1Predicted: 102, latestRiskLevel: RiskLevel.LOW, latestRiskScore: 12,
      lastAssessment: new Date('2026-05-09T10:00:00Z'), department: 'General Practice',
      referringDoctor: 'Dr. Lisa Torres',
    },
    {
      id: 'PT-2026-0774', name: 'Sofia Morales', age: 63, sex: Sex.FEMALE, bmi: 31.2,
      smokingStatus: SmokingStatus.FORMER, packYears: 15, biomassExposure: true, occupationalDust: false,
      dyspnoeaGrade: 1, chronicCough: false, sputumProduction: false, wheezingHistory: false,
      cardiovascularDisease: false, diabetesMellitus: true, priorRespiratoryInfection: false,
      fev1Predicted: 82, latestRiskLevel: RiskLevel.MODERATE, latestRiskScore: 45,
      lastAssessment: new Date('2026-05-08T13:20:00Z'), department: 'Endocrinology',
      referringDoctor: 'Dr. Mark Jensen',
    },
    {
      id: 'PT-2026-0761', name: 'Arthur Williams', age: 74, sex: Sex.MALE, bmi: 19.8,
      smokingStatus: SmokingStatus.FORMER, packYears: 45, biomassExposure: false, occupationalDust: true,
      dyspnoeaGrade: 3, chronicCough: true, sputumProduction: true, wheezingHistory: true,
      cardiovascularDisease: true, diabetesMellitus: false, priorRespiratoryInfection: true,
      fev1Predicted: 48, latestRiskLevel: RiskLevel.CRITICAL, latestRiskScore: 91,
      lastAssessment: new Date('2026-05-08T09:00:00Z'), department: 'Respiratory Medicine',
      referringDoctor: 'Dr. Sarah Mitchell',
    },
    {
      id: 'PT-2026-0755', name: 'Claire Dubois', age: 52, sex: Sex.FEMALE, bmi: 25.6,
      smokingStatus: SmokingStatus.NEVER, packYears: 0, biomassExposure: true, occupationalDust: true,
      dyspnoeaGrade: 1, chronicCough: true, sputumProduction: false, wheezingHistory: false,
      cardiovascularDisease: false, diabetesMellitus: false, priorRespiratoryInfection: true,
      fev1Predicted: 85, latestRiskLevel: RiskLevel.MODERATE, latestRiskScore: 41,
      lastAssessment: new Date('2026-05-07T14:10:00Z'), department: 'General Practice',
      referringDoctor: 'Dr. Lisa Torres',
    },
  ];

  let created = 0;
  for (const p of demoPatients) {
    const exists = await patientRepo.findOne({ where: { id: p.id } });
    if (!exists) {
      await patientRepo.save(patientRepo.create(p));
      created++;
    }
  }
  console.log(`✅ Seeded ${created} demo patient(s) (${demoPatients.length - created} already existed)`);

  await app.close();
  console.log('🌱 Seeding complete.');
}

seed().catch((err) => {
  console.error('❌ Seeding failed:', err);
  process.exit(1);
});
