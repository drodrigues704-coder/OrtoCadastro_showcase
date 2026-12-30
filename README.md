# OrtoCadastro

Exercício de cadastro predial de um bairro em Vieira do Minho. Fiz o voo de drone, medi os pontos de controlo no terreno, processei o ortomosaico e digitalizei os prédios sobre ele no ArcGIS Pro.

**[Abrir a aplicação](https://drodrigues704-coder.github.io/OrtoCadastro_showcase/)**

![A aplicação, com os prédios e os edifícios sobre o ortomosaico](captura_app.jpg)

A aplicação mostra o ortomosaico, os prédios, os edifícios, os pontos de controlo e os pontos de captura. Tem uma cortina para comparar o ortomosaico com as ortofotos de 2018 ou de 2021 da Direção-Geral do Território. As coordenadas à volta do mapa estão em ETRS89 / PT-TM06.

| Voo de drone, dezembro de 2026 | Ortofoto da DGT, 2021 |
|---|---|
| ![Ortomosaico de drone](data/recortes/comparacao_drone.jpg) | ![Ortofoto da DGT](data/recortes/comparacao_dgt2021.jpg) |

As duas imagens mostram a mesma janela de 84 por 60 m.

## Resultados

<!-- estatisticas:inicio -->
| | Número | Área (m²) |
|---|---:|---:|
| Prédios | 30 | 6 344,0 |
| Habitação | 30 | 1 912,0 |
| Garagem | 9 | 353,7 |
| Anexo | 5 | 87,7 |
| Total de edifícios | 44 | 2 353,3 |
| Logradouro | | 3 990,7 |

A área mediana dos prédios é de 156,0 m².

A digitalização ainda está em curso, com garagens e anexos ainda incompletos. Por isso o logradouro está sobrestimado.

A última edição da digitalização foi a 14 de dezembro de 2026.
<!-- estatisticas:fim -->

As áreas são calculadas em EPSG:3763 a partir da geometria. O logradouro é a área do prédio menos a dos edifícios.

## Metodologia

```mermaid
flowchart LR
  A[Voo, 366 fotos] --> C[Metashape]
  B[11 GCP, RTK] --> C
  C --> D[Ortomosaico 2 cm]
  D --> E[Digitalização no ArcGIS Pro]
  E --> F[Pipeline Python]
  D --> F
  F --> G[GeoJSON, tiles e catálogo]
  G --> H[Aplicação web]
```

### Voo

| | |
|---|---|
| Data | 5 de dezembro de 2026 |
| Drone | DJI Mini 5 Pro |
| Fotografias | 366, com o gimbal a −90º |
| Altura de voo | 38,4 m |
| GSD | 6,9 mm |
| Área coberta | 3,78 ha |

### Pontos de controlo

Medi 11 alvos com um Emlid Reach RS3 em RTK. Todos ficaram com solução FIX. O RMS foi de 1,2 cm em cada eixo planimétrico e de 1,1 a 1,6 cm em altitude. As cotas são ortométricas, com o modelo GeodPT08.

Os alvos chamam-se GCP_0 a GCP_9 e BASE. Apesar do nome, o BASE é um alvo como os outros, medido com o recetor móvel. A estação base RTK ficou a cerca de 31 m dele.

A correção veio de uma base local, a 123 m no máximo. Obtive as coordenadas da base pela ReNEP, a rede de estações permanentes da DGT. Os 1,2 cm são relativos a essa base.

| Alvo do GCP_7, a 2 cm por píxel | Passadeira e GCP_4, a 2 cm por píxel |
|---|---|
| ![Alvo do GCP_7](data/recortes/alvo_gcp.jpg) | ![Passadeira e GCP_4](data/recortes/rua.jpg) |

### Processamento

Usei o Agisoft Metashape 2.2.1.

- Máscara para o trem de aterragem, que aparecia nas fotografias.
- Compensação do rolling shutter.
- Autocalibração de f, cx, cy, k1 a k3, p1 e p2.
- As 366 fotografias ficaram alinhadas, com erro de reprojeção de 2,3 px.

| Produto | Resultado | Tempo |
|---|---|---:|
| Nuvem densa | 240 milhões de pontos | 9 h 21 min |
| DEM | 1,38 cm por píxel | 4 min |
| Ortomosaico | 2 cm por píxel | 22 min |

![Telhados a 2 cm por píxel](data/recortes/telhados.jpg)

## Precisão

| RMSE (cm) | E | N | Z |
|---|---:|---:|---:|
| Teste independente, 3 check points | 2,3 | 1,0 | 12,0 |
| Ajuste final, 11 GCP de controlo | 1,8 | 1,6 | 5,7 |

No teste independente, os pontos GCP_7, GCP_8 e GCP_9 ficaram fora do ajuste. É esta linha que mede a qualidade do levantamento. No ajuste final usei os 11 pontos como controlo, com um erro total de 6,1 cm e de 1,6 px nas imagens.

### O erro em altitude tem um padrão

Os quatro pontos do centro do bairro têm erro positivo, entre 4,8 e 8,9 cm. Na periferia o erro é negativo em seis dos sete pontos e chega a −10,9 cm no GCP_1.

Um voo só com fotografias verticais costuma deixar a superfície ligeiramente abaulada. É a explicação mais provável, mas falta confirmá-la com fotografias oblíquas. Os três check points estão no centro, onde este efeito é maior. As áreas dos prédios são planimétricas e não dependem dele.

### Verificação com dados da DGT

Com a ortofoto de 2021 por baixo, o ortomosaico parece deslocado. Nas duas passadeiras que medi, a diferença é de 1,4 m. Um erro nas coordenadas da base teria o mesmo aspeto, por isso fui verificar com o LiDAR da DGT de 2025.

Usei 43 edifícios com pontos LiDAR de telhado e de solo à volta. Desloquei o contorno de cada um numa grelha de ±2 m, em passos de 10 cm. Em cada deslocação contei os pontos de telhado que ficam dentro e os de solo que ficam fora. A melhor deslocação média foi de 0,1 m para oeste e 0,1 m para sul. Reamostrei os edifícios 1000 vezes. O intervalo de 95 % fica todo a menos de 0,3 m do ortomosaico.

Nas cotas, ajustei um plano aos pontos de solo LiDAR a menos de 1 m de cada alvo. Os 11 alvos ficam, em mediana, 6 cm abaixo desse plano.

Medi depois os três mapas de base da aplicação.

<!-- verificacao:inicio -->
![Esquema com o desvio de cada mapa de base face ao ortomosaico](data/esquemas/desvios.svg)

| Mapa de base | Distância ao ortomosaico | Lado do desvio | Amostra |
|---|---:|---|---|
| DGT 2018 | 0,4 m | sudoeste | 2 passadeiras |
| OpenStreetMap | 0,6 m | sudeste | 39 edifícios |
| DGT 2021 | 1,4 m | nordeste | 2 passadeiras |
<!-- verificacao:fim -->

Em cada mapa de base, a seta liga o ortomosaico à posição das mesmas marcas. Um erro no levantamento desviava as três bases para o mesmo lado. Aqui cada uma está desviada para um lado diferente. A maior diferença é a da ortofoto de 2021. A aplicação abre com a de 2018, mas a outra continua disponível. O LiDAR exclui um erro da ordem do metro. Não chega para comprovar os centímetros.

## Regras da digitalização

- Todos os prédios estão delimitados por muros. Na maioria dos casos o muro vê-se bem no ortomosaico. Em alguns prédios não se vê com clareza e o limite é uma interpretação minha.
- A estrema passa pelo meio do muro. É a regra das NETCP v2.0 para o muro comum a dois prédios, no ponto 6.4.9. Quando o muro é de um só prédio, a norma manda usar a face exterior. A imagem não mostra de quem é cada muro.
- A área de implantação segue o contorno da cobertura. Inclui o beiral, por isso é maior do que a área medida pelas paredes.
- As coberturas sobre as entradas, que só abrigam da chuva, ficam fora do edifício e contam como logradouro.
- Os prédios e os edifícios mostram o bairro como estava no dia do voo, 5 de dezembro de 2026.
- As ocupações de facto vão ficar numa camada própria, sem alterar os prédios originais. Essa camada ainda não existe.
- A topologia é validada no ArcGIS Pro, com regras contra sobreposições e buracos entre prédios. O pipeline volta a verificá-la com as regras das NETCP v2.0.

<!-- limites:inicio -->
Limites incertos: P020 na parte lateral. P022, P023 e P024 na parte de trás, junto ao monte.
<!-- limites:fim -->

Um limite bem desenhado mostra onde está o muro. Não mostra se o muro coincide com o limite legal do prédio.

## Validação pelas NETCP v2.0

As NETCP v2.0 são as normas técnicas de cadastro predial da DGT, publicadas em dezembro de 2026. O pipeline aplica as regras do ponto 16 que dependem só da geometria dos prédios. Corre sobre um GeoPackage em EPSG:3763 com a camada `predio` do Anexo F, que fica no repositório privado.

<!-- netcp:inicio -->
| Código | Regra | Resultado |
|---|---|---|
| G02 | As geometrias são do tipo polígono | Cumpre |
| G04 | As geometrias submetidas estão em 2D | Cumpre |
| G05 | As coordenadas estão no sistema de referência oficial aplicável ao território | Cumpre |
| G06 | Não existem geometrias inválidas | Cumpre |
| G07 | Não existem geometrias do tipo multipolígono | Cumpre |
| G09 | Cada polígono tem, pelo menos, três nós distintos | Cumpre |
| T01 | Não existem vértices redundantes ou duplicados | Não cumpre: 19 casos, em P001, P006, P007, P012, P013, P018, P021 e P024 |
| T02 | Não existem vértices em falta entre estremas comuns | Não cumpre: 3 casos, em P016, P017, P019, P021, P022 e P023 |
| T04 | Não existem auto-interseções nem auto-contactos | Cumpre |
| T06 | Não existem sobreposições entre polígonos da mesma camada ou de camadas diferentes | Cumpre |
| T07 | Não existem lacunas entre os polígonos, da mesma camada ou de camadas diferentes | Não cumpre: 1 caso, em P016 e P017 |
| C01 | Os identificadores são únicos e válidos | Cumpre |

Cumprem-se 9 das 12 regras verificadas. Os casos em falta ficam para corrigir no ArcGIS Pro.

As tolerâncias são fixadas pela DGT, fora da norma. Usei 1 mm para vértices coincidentes, 1 cm para a estrema comum e 1 cm² para as lacunas. Uma fresta aberta conta como lacuna quando tem menos de 20 cm de largura.
<!-- netcp:fim -->

As outras regras precisam de dados que este exercício não tem, como a Carta Cadastral, a camada de estremas ou as tabelas de titulares.

## Pipeline

O pipeline é um conjunto de scripts Python que corre sempre que a digitalização muda. O código fica privado. As etapas são estas:

1. Lê os prédios, os edifícios e a área de interesse da geodatabase do ArcGIS Pro, sem a alterar.
2. Valida a geometria. Repara polígonos inválidos e avisa quando um edifício sai do prédio ou quando dois prédios se sobrepõem. Se encontrar dois prédios com o mesmo identificador, interrompe a corrida. Depois grava o GeoPackage dos prédios e aplica-lhe as regras das NETCP.
3. Recalcula áreas e perímetros em EPSG:3763. Os valores escritos na geodatabase não são usados.
4. Lê o relatório do Metashape. Lê também os ficheiros exportados das câmaras e dos marcadores. Confirma que as coordenadas dos GCP são as mesmas no Emlid e no Metashape. O RMSE recalculado tem de ser igual ao do relatório.
5. Recorta o ortomosaico pela área de interesse e gera tiles WebP do zoom 16 ao 21.
6. Escreve os GeoJSON em EPSG:4326, com 7 casas decimais e só com os campos autorizados.
7. Junta tudo num catálogo, `data/catalog.json`. A aplicação constrói camadas, pop-ups e tabelas a partir dele.
8. Gera este site. A publicação é cancelada se aparecer um campo não autorizado, um dado pessoal do CSV do Emlid, metadados EXIF, um caminho local, um GeoTIFF ou tiles acima do zoom 21.

Os testes automáticos confirmam, por exemplo, que o logradouro é igual à área dos prédios menos a dos edifícios e que cada ficheiro do catálogo existe com o número de elementos, os campos e a área total declarados.

## Dados

Os GeoJSON publicados estão em [`data/geojson`](data/geojson). As coordenadas estão em EPSG:4326 e as áreas em metros quadrados, calculadas em EPSG:3763. Os campos de cada camada estão descritos em [`data/catalog.json`](data/catalog.json).

Cada edifício identifica-se pelo par `id_predio` e `id_edif`. O `id_edif` recomeça em cada prédio, por isso há um E1 em quase todos.

Nos pontos de controlo, os campos `erro_e_cm`, `erro_n_cm` e `erro_z_cm` são os resíduos do ajuste final, com os 11 alvos como controlo. Do teste independente só guardei o RMSE dos três check points.

## Ferramentas

| Etapa | Ferramenta |
|---|---|
| Voo | DJI Mini 5 Pro |
| Pontos de controlo | Emlid Reach RS3 |
| Fotogrametria | Agisoft Metashape Professional 2.2.1 |
| Digitalização e topologia | ArcGIS Pro 3.0.3 |
| Pipeline | Python 3.11, GDAL 3.13, GeoPandas 1.2, Shapely 2.2, pyproj 3.7, Pillow 13 |
| Verificação com LiDAR | laspy 2.7 |
| Aplicação | Leaflet 1.9.4 e proj4js 2.15, sem compilação |

## Limites deste trabalho

É um exercício técnico. Os limites não são legais e não substituem a carta cadastral, o registo predial nem o BUPi.

Não publico dados sobre os moradores. O ortomosaico completo também não está aqui. Na aplicação a imagem fica a cerca de 6 cm por píxel, e a 2 cm só há os três recortes desta página.

## Autor

[Daniel Rodrigues](https://drodrigues704-coder.github.io)
