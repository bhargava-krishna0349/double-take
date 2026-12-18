import { sqliteTable, text, integer, real, primaryKey, index } from "drizzle-orm/sqlite-core"

export const members = sqliteTable("members", {
  owner: text().notNull().unique(), id: text().primaryKey(),
  name: text().notNull(), avatar: integer().notNull(), active: integer().notNull().default(0)
})
export const reviews = sqliteTable("reviews", {
  author:text().notNull().references(()=>members.id,{onDelete:'cascade'}),
  film:text().notNull(), rating:real().notNull(), tags:text().notNull(),
  note:text().notNull(), edited:integer().notNull()
}, r=>[primaryKey({columns:[r.author,r.film]}),index("films_idx").on(r.film)])
export const choices = sqliteTable("choices", {
  sender:text().notNull().references(()=>members.id,{onDelete:'cascade'}),
  recipient:text().notNull().references(()=>members.id,{onDelete:'cascade'}),
  decision:text().notNull(), contact:text()
}, r=>[primaryKey({columns:[r.sender,r.recipient]}),index("recipient_idx").on(r.recipient)])
