export const districts = [
  { name: 'San Pedro', areas: ['Alhambra', 'Azaleas', 'Carmiol', 'Cedral', 'Collados del Este', 'Dent', 'El Pinto', 'Francisco Peralta', 'Fuentes', 'Gazel', 'González Flores', 'Granja / La Granja', 'Kezia', 'Lidia', 'Los Yoses', 'Lourdes', 'Lugano', 'Monterrey', 'Nadori', 'Oriente', 'Pinto', 'Prados del Este'] },
  { name: 'Sabanilla', areas: ['Arboledas', 'Bloquera', 'Cedros', 'Damiana', 'El Cristo', 'El Rodeo', 'Emmanuel', 'Españolita', 'Frutos Umaña', 'La Familia', 'Luciana', 'Málaga', 'Maravilla', 'Marsella', 'Paso Real', 'Prado', 'Prados del Este', 'Rosales', 'Sabanilla (centro)', 'San Marino', 'Toscana', 'Tulín'] },
  { name: 'Mercedes', areas: ['Betania', 'Alma Mater', 'Damiana', 'Dent', 'Guaymí', 'Lantana', 'Mercedes', 'Negritos', 'Paso Hondo', 'Paulina', 'Profesores'] },
  { name: 'San Rafael', areas: ['San Rafael (centro)', 'Alameda', 'Alfred Nobel', 'Andrómeda', 'Begonia', 'Cuesta Grande', 'El Cristo', 'El Roble', 'Estéfana', 'Eucaliptos', 'Europa', 'Higuerillas', 'Holandés', 'Liburgia', 'Los Jaules', 'Mansiones', 'Maruz', 'Rialto', 'Río Torres', 'Salitrillos', 'Sinaí', 'Sol del Este', 'Viaronda', 'Vista'] },
] as const;

export type District = (typeof districts)[number];
