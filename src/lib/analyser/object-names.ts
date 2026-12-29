// Words for the 80 things the finder knows, by COCO class id. Lower case, one thing, nominative.
// Four are wider than the COCO name, because the finder uses them wider: "tv" is any screen, "teddy bear" any soft toy, "dining table" any table, "sports ball" any ball.
export interface ObjectName { en: string; uk: string }
export const NAMES: Readonly<Record<number, ObjectName>> = {
	1: { en: 'person', uk: 'людина' }, 2: { en: 'bicycle', uk: 'велосипед' }, 3: { en: 'car', uk: 'автомобіль' }, 4: { en: 'motorcycle', uk: 'мотоцикл' },
	5: { en: 'aeroplane', uk: 'літак' }, 6: { en: 'bus', uk: 'автобус' }, 7: { en: 'train', uk: 'поїзд' }, 8: { en: 'truck', uk: 'вантажівка' },
	9: { en: 'boat', uk: 'човен' }, 10: { en: 'traffic light', uk: 'світлофор' }, 11: { en: 'fire hydrant', uk: 'пожежний гідрант' }, 13: { en: 'stop sign', uk: 'знак «стоп»' },
	14: { en: 'parking meter', uk: 'паркомат' }, 15: { en: 'bench', uk: 'лавка' }, 16: { en: 'bird', uk: 'птах' }, 17: { en: 'cat', uk: 'кіт' },
	18: { en: 'dog', uk: 'собака' }, 19: { en: 'horse', uk: 'кінь' }, 20: { en: 'sheep', uk: 'вівця' }, 21: { en: 'cow', uk: 'корова' },
	22: { en: 'elephant', uk: 'слон' }, 23: { en: 'bear', uk: 'ведмідь' }, 24: { en: 'zebra', uk: 'зебра' }, 25: { en: 'giraffe', uk: 'жираф' },
	27: { en: 'backpack', uk: 'рюкзак' }, 28: { en: 'umbrella', uk: 'парасоля' }, 31: { en: 'handbag', uk: 'сумка' }, 32: { en: 'tie', uk: 'краватка' },
	33: { en: 'suitcase', uk: 'валіза' }, 34: { en: 'frisbee', uk: 'фрисбі' }, 35: { en: 'skis', uk: 'лижі' }, 36: { en: 'snowboard', uk: 'сноуборд' },
	37: { en: 'ball', uk: 'м’яч' }, 38: { en: 'kite', uk: 'повітряний змій' }, 39: { en: 'baseball bat', uk: 'бейсбольна бита' }, 40: { en: 'baseball glove', uk: 'бейсбольна рукавиця' },
	41: { en: 'skateboard', uk: 'скейтборд' }, 42: { en: 'surfboard', uk: 'дошка для серфінгу' }, 43: { en: 'tennis racket', uk: 'тенісна ракетка' }, 44: { en: 'bottle', uk: 'пляшка' },
	46: { en: 'wine glass', uk: 'келих' }, 47: { en: 'cup', uk: 'чашка' }, 48: { en: 'fork', uk: 'виделка' }, 49: { en: 'knife', uk: 'ніж' },
	50: { en: 'spoon', uk: 'ложка' }, 51: { en: 'bowl', uk: 'миска' }, 52: { en: 'banana', uk: 'банан' }, 53: { en: 'apple', uk: 'яблуко' },
	54: { en: 'sandwich', uk: 'сендвіч' }, 55: { en: 'orange', uk: 'апельсин' }, 56: { en: 'broccoli', uk: 'броколі' }, 57: { en: 'carrot', uk: 'морква' },
	58: { en: 'hot dog', uk: 'хот-дог' }, 59: { en: 'pizza', uk: 'піца' }, 60: { en: 'doughnut', uk: 'пончик' }, 61: { en: 'cake', uk: 'торт' },
	62: { en: 'chair', uk: 'стілець' }, 63: { en: 'sofa', uk: 'диван' }, 64: { en: 'potted plant', uk: 'рослина в горщику' }, 65: { en: 'bed', uk: 'ліжко' },
	67: { en: 'table', uk: 'стіл' }, 70: { en: 'toilet', uk: 'унітаз' }, 72: { en: 'screen', uk: 'екран' }, 73: { en: 'laptop', uk: 'ноутбук' },
	74: { en: 'computer mouse', uk: 'комп’ютерна миша' }, 75: { en: 'remote control', uk: 'пульт' }, 76: { en: 'keyboard', uk: 'клавіатура' }, 77: { en: 'phone', uk: 'телефон' },
	78: { en: 'microwave', uk: 'мікрохвильовка' }, 79: { en: 'oven', uk: 'духовка' }, 80: { en: 'toaster', uk: 'тостер' }, 81: { en: 'sink', uk: 'раковина' },
	82: { en: 'refrigerator', uk: 'холодильник' }, 84: { en: 'book', uk: 'книга' }, 85: { en: 'clock', uk: 'годинник' }, 86: { en: 'vase', uk: 'ваза' },
	87: { en: 'scissors', uk: 'ножиці' }, 88: { en: 'soft toy', uk: 'м’яка іграшка' }, 89: { en: 'hair dryer', uk: 'фен' }, 90: { en: 'toothbrush', uk: 'зубна щітка' },
};
