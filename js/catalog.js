// Imagens de domínio público hospedadas no Wikimedia Commons.
// "files" lista nomes de arquivo candidatos no Commons, em ordem de preferência: o jogo
// pergunta à API do Commons qual existe e qual a URL da miniatura no tamanho certo.
// "aspect" é a proporção aproximada (largura / altura), usada só para estimar o
// número máximo de peças antes de a imagem carregar.
window.CATALOG = [
  {
    id: 'mona-lisa', tipo: 'Pintura', titulo: 'Mona Lisa', autor: 'Leonardo da Vinci', ano: 'c. 1503–1519',
    acervo: 'Museu do Louvre, Paris', aspect: 0.67,
    files: ['Mona_Lisa,_by_Leonardo_da_Vinci,_from_C2RMF_retouched.jpg'],
  },
  {
    id: 'noite-estrelada', tipo: 'Pintura', titulo: 'A Noite Estrelada', autor: 'Vincent van Gogh', ano: '1889',
    acervo: 'MoMA, Nova York', aspect: 1.26,
    files: ['VanGogh-starry_night_ballance1.jpg', 'VanGogh-starry_night.jpg'],
  },
  {
    id: 'grande-onda', tipo: 'Xilogravura', titulo: 'A Grande Onda de Kanagawa', autor: 'Katsushika Hokusai', ano: 'c. 1831',
    acervo: 'Coleção pública', aspect: 1.48,
    files: ['Tsunami_by_hokusai_19th_century.jpg'],
  },
  {
    id: 'brinco-perola', tipo: 'Pintura', titulo: 'Moça com Brinco de Pérola', autor: 'Johannes Vermeer', ano: 'c. 1665',
    acervo: 'Mauritshuis, Haia', aspect: 0.86,
    files: ['1665_Girl_with_a_Pearl_Earring.jpg'],
  },
  {
    id: 'nascimento-venus', tipo: 'Pintura', titulo: 'O Nascimento de Vênus', autor: 'Sandro Botticelli', ano: 'c. 1485',
    acervo: 'Galleria degli Uffizi, Florença', aspect: 1.6,
    files: ['Sandro_Botticelli_-_La_nascita_di_Venere_-_Google_Art_Project_-_edited.jpg'],
  },
  {
    id: 'beijo', tipo: 'Pintura', titulo: 'O Beijo', autor: 'Gustav Klimt', ano: '1907–1908',
    acervo: 'Belvedere, Viena', aspect: 1.0,
    files: ['The_Kiss_-_Gustav_Klimt_-_Google_Cultural_Institute.jpg'],
  },
  {
    id: 'impressao', tipo: 'Pintura', titulo: 'Impressão, Nascer do Sol', autor: 'Claude Monet', ano: '1872',
    acervo: 'Musée Marmottan Monet, Paris', aspect: 1.3,
    files: ['Claude_Monet,_Impression,_soleil_levant.jpg'],
  },
  {
    id: 'girassois', tipo: 'Pintura', titulo: 'Os Girassóis', autor: 'Vincent van Gogh', ano: '1888',
    acervo: 'National Gallery, Londres', aspect: 0.79,
    files: ['Vincent_Willem_van_Gogh_127.jpg'],
  },
  {
    id: 'rio-pao-de-acucar', tipo: 'Fotografia', titulo: 'Pão de Açúcar, Rio de Janeiro', autor: 'Marc Ferrez', ano: 'década de 1870',
    acervo: 'J. Paul Getty Museum', aspect: 1.32,
    files: ['Comissao-Geologica-do-Imperio-Album2-Foto160-Getty_(cropped).jpg', 'Comissao-Geologica-do-Imperio-Album2-Foto160-Getty.jpg'],
  },
  {
    id: 'grito', tipo: 'Pintura', titulo: 'O Grito', autor: 'Edvard Munch', ano: '1893',
    acervo: 'Galeria Nacional da Noruega, Oslo', aspect: 0.8,
    files: ['Edvard_Munch,_1893,_The_Scream,_oil,_tempera_and_pastel_on_cardboard,_91_x_73_cm,_National_Gallery_of_Norway.jpg'],
  },
  {
    id: 'bolinha-azul', tipo: 'Fotografia', titulo: 'A Bolinha Azul (Blue Marble)', autor: 'Tripulação da Apollo 17 / NASA', ano: '1972',
    acervo: 'NASA', aspect: 1.0,
    files: ['The_Earth_seen_from_Apollo_17.jpg'],
  },
  {
    id: 'nascer-da-terra', tipo: 'Fotografia', titulo: 'Nascer da Terra (Earthrise)', autor: 'William Anders / NASA', ano: '1968',
    acervo: 'NASA', aspect: 1.0,
    files: ['NASA-Apollo8-Dec24-Earthrise.jpg'],
  },
  {
    id: 'mae-migrante', tipo: 'Fotografia', titulo: 'Mãe Migrante', autor: 'Dorothea Lange', ano: '1936',
    acervo: 'Biblioteca do Congresso dos EUA', aspect: 0.8,
    files: ['Lange-MigrantMother02.jpg'],
  },
  {
    id: 'einstein', tipo: 'Fotografia', titulo: 'Einstein mostrando a língua', autor: 'Arthur Sasse (INS)', ano: '1951',
    acervo: 'International News Service', aspect: 0.78,
    nota: 'Domínio público nos EUA (publicada sem aviso de copyright); pode ter restrições em outros países.',
    files: ['Albert_Einstein_sticks_his_tongue.jpg'],
  },
];
