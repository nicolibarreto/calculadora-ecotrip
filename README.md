# EcoTrip

EcoTrip e uma calculadora de impacto ambiental para viagens. O projeto tem backend em Node.js puro e frontend estatico com HTML, CSS e JavaScript.

## Funcionalidades

- Calcula emissoes aproximadas de CO2e por pessoa.
- Considera distancia, ida e volta, quantidade de passageiros, transporte e hospedagem.
- Compara o impacto entre aviao, carro, carro eletrico, onibus, trem e bicicleta.
- Mostra equivalencia em arvores por ano.
- Gera recomendacoes para reduzir o impacto da viagem.

## Como rodar

```bash
npm start
```

Depois acesse:

```text
http://localhost:3000
```

## API

### `POST /api/calculate`

Exemplo de corpo:

```json
{
  "distanceKm": 320,
  "passengers": 2,
  "transport": "bus",
  "roundTrip": true,
  "accommodation": "hostel",
  "accommodationNights": 2
}
```

Transportes aceitos:

- `plane`
- `car_gasoline`
- `car_electric`
- `bus`
- `train`
- `bike`

Hospedagens aceitas:

- `none`
- `camping`
- `hostel`
- `hotel_standard`
- `hotel_luxury`

## Observacao

Os fatores de emissao sao estimativas medias para fins educacionais. Para relatorios oficiais, use fontes certificadas e fatores especificos por pais, frota, ocupacao e matriz energetica.
