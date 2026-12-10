import { eq, isNull, sql } from 'drizzle-orm'
import { directorySchema, districts, schools } from './directory.ts'
import { users } from './identity.ts'

export const participants = directorySchema.view('participants').as((qb) =>
  qb
    .select({
      userId: sql<string>`${users.id}`.as('user_id'),
      fullName: users.fullName,
      email: users.email,
      phone: users.phone,
      role: users.role,
      isActive: users.isActive,
      districtId: sql<string | null>`${districts.id}`.as('district_id'),
      districtName: sql<string | null>`${districts.name}`.as('district_name'),
      schoolId: sql<string | null>`${schools.id}`.as('school_id'),
      schoolName: sql<string | null>`${schools.name}`.as('school_name'),
      community: schools.community,
    })
    .from(users)
    .leftJoin(districts, eq(users.districtId, districts.id))
    .leftJoin(schools, eq(users.schoolId, schools.id))
    .where(isNull(users.archivedAt)),
)
