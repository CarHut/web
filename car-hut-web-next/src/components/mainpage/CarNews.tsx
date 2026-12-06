import news1 from '../../assets/images/mainpage/news1.png'
import news2 from '../../assets/images/mainpage/news2.png'

interface NewsItem {
  type: string
  title: string
  summary: string
  date: string
  author: string
  image: string
}

const NEWS: NewsItem[] = [
  {
    type: 'Article',
    title: 'Dodge Charger drops V8 for straight-six and electric power',
    summary:
      'All-new muscle car seats five, hits 60mph in 3.3sec and promises Hellcat levels of noise, even in EV...',
    date: '2024-03-06',
    author: 'Jan Kapral',
    image: news1,
  },
  {
    type: 'Review',
    title: 'Volkswagen Passat - From £38,490',
    summary:
      'The Passat is larger, roomier, smoother-riding, more engaging to drive and more impressive inside ...',
    date: '2024-03-06',
    author: 'Jan Kapral',
    image: news2,
  },
]

const dateFormat = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })

export function CarNews() {
  return (
    <section aria-labelledby="car-news">
      <h2 id="car-news" className="text-xl font-semibold">
        Car news
      </h2>
      <ul className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-4">
        {NEWS.map((item) => (
          <li key={item.title}>
            <article className="flex h-full flex-col overflow-hidden rounded-xl border border-border bg-surface">
              <img src={item.image} alt="" className="h-44 w-full object-cover" loading="lazy" />
              <div className="flex flex-1 flex-col gap-2 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-accent">{item.type}</p>
                <h3 className="font-semibold">{item.title}</h3>
                <p className="text-sm text-muted">{item.summary}</p>
                <p className="mt-auto pt-2 text-xs text-muted">
                  <time dateTime={item.date}>{dateFormat.format(new Date(item.date))}</time> · {item.author}
                </p>
              </div>
            </article>
          </li>
        ))}
      </ul>
    </section>
  )
}
