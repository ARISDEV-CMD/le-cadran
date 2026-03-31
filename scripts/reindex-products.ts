async function main() {
  console.log(
    JSON.stringify(
      {
        indexed: 0,
        skipped: true,
        engine: 'postgres',
        message: 'Aucune reindexation requise avec la recherche PostgreSQL.',
      },
      null,
      2
    )
  )
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
