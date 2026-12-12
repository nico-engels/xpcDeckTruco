import { boolean, create, enums, Infer, number, object, optional, string } from "superstruct";

export enum Persistence {
  none = 'none',
  typeOrmSqlite = 'typeorm-sqlite',
};

const appConfigSchema = object({
  httpPort: number(),
  mainPersistence: enums(Object.values(Persistence)),
});

const config: Infer<typeof appConfigSchema> = {
  httpPort: (Number(process.env.HTTP_PORT) || 7701) as number,
  mainPersistence: process.env.MAIN_PERSISTENCE! as Persistence,
} as const;

export const AppConfig = create(config, appConfigSchema);