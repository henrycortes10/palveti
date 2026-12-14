import { PrismaClient, UserRole } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const adminEmail = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  const adminName = process.env.SEED_ADMIN_NAME?.trim() || "Administrador PALVETI";

  if (!adminEmail || !adminPassword) {
    throw new Error(
      "Debes definir SEED_ADMIN_EMAIL y SEED_ADMIN_PASSWORD en tu archivo .env antes de ejecutar el seed."
    );
  }

  if (adminPassword.length < 8) {
    throw new Error("SEED_ADMIN_PASSWORD debe tener al menos 8 caracteres.");
  }

  const passwordHash = await bcrypt.hash(adminPassword, 12);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      name: adminName,
      role: UserRole.ADMIN,
      isActive: true,
    },
    create: {
      name: adminName,
      email: adminEmail,
      passwordHash,
      role: UserRole.ADMIN,
      isActive: true,
    },
  });

  await prisma.companySettings.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      businessName: "",
      nit: "",
      dv: "",
      taxRegime: "",
      address: "",
      city: "",
      department: "",
      phone: "",
      email: "",
      website: "",
      logoUrl: "",
      pdfFooterNote: "",
      defaultMarginPct: 45,
      overheadCostPerUnit: 0,
    },
  });

  console.log(`Usuario administrador inicial verificado/creado: ${adminEmail}`);
}

main()
  .catch((error) => {
    console.error("Error ejecutando seed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
