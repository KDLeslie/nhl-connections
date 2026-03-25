/* Purpose: Provide stable NHL team-id to display-name metadata from NHL stats team directory snapshots. */

const NHL_TEAM_DIRECTORY_BY_ID = Object.freeze({
  '1': { fullName: 'New Jersey Devils', triCode: 'NJD' },
  '2': { fullName: 'New York Islanders', triCode: 'NYI' },
  '3': { fullName: 'New York Rangers', triCode: 'NYR' },
  '4': { fullName: 'Philadelphia Flyers', triCode: 'PHI' },
  '5': { fullName: 'Pittsburgh Penguins', triCode: 'PIT' },
  '6': { fullName: 'Boston Bruins', triCode: 'BOS' },
  '7': { fullName: 'Buffalo Sabres', triCode: 'BUF' },
  '8': { fullName: 'Montreal Canadiens', triCode: 'MTL' },
  '9': { fullName: 'Ottawa Senators', triCode: 'OTT' },
  '10': { fullName: 'Toronto Maple Leafs', triCode: 'TOR' },
  '11': { fullName: 'Atlanta Thrashers', triCode: 'ATL' },
  '12': { fullName: 'Carolina Hurricanes', triCode: 'CAR' },
  '13': { fullName: 'Florida Panthers', triCode: 'FLA' },
  '14': { fullName: 'Tampa Bay Lightning', triCode: 'TBL' },
  '15': { fullName: 'Washington Capitals', triCode: 'WSH' },
  '16': { fullName: 'Chicago Blackhawks', triCode: 'CHI' },
  '17': { fullName: 'Detroit Red Wings', triCode: 'DET' },
  '18': { fullName: 'Nashville Predators', triCode: 'NSH' },
  '19': { fullName: 'St. Louis Blues', triCode: 'STL' },
  '20': { fullName: 'Calgary Flames', triCode: 'CGY' },
  '21': { fullName: 'Colorado Avalanche', triCode: 'COL' },
  '22': { fullName: 'Edmonton Oilers', triCode: 'EDM' },
  '23': { fullName: 'Vancouver Canucks', triCode: 'VAN' },
  '24': { fullName: 'Anaheim Ducks', triCode: 'ANA' },
  '25': { fullName: 'Dallas Stars', triCode: 'DAL' },
  '26': { fullName: 'Los Angeles Kings', triCode: 'LAK' },
  '27': { fullName: 'Phoenix Coyotes', triCode: 'PHX' },
  '28': { fullName: 'San Jose Sharks', triCode: 'SJS' },
  '29': { fullName: 'Columbus Blue Jackets', triCode: 'CBJ' },
  '30': { fullName: 'Minnesota Wild', triCode: 'MIN' },
  '31': { fullName: 'Minnesota North Stars', triCode: 'MNS' },
  '32': { fullName: 'Quebec Nordiques', triCode: 'QUE' },
  '33': { fullName: 'Winnipeg Jets (1979)', triCode: 'WIN' },
  '34': { fullName: 'Hartford Whalers', triCode: 'HFD' },
  '35': { fullName: 'Colorado Rockies', triCode: 'CLR' },
  '36': { fullName: 'Ottawa Senators (1917)', triCode: 'SEN' },
  '37': { fullName: 'Hamilton Tigers', triCode: 'HAM' },
  '38': { fullName: 'Pittsburgh Pirates', triCode: 'PIR' },
  '39': { fullName: 'Philadelphia Quakers', triCode: 'QUA' },
  '40': { fullName: 'Detroit Cougars', triCode: 'DCG' },
  '41': { fullName: 'Montreal Wanderers', triCode: 'MWN' },
  '42': { fullName: 'Quebec Bulldogs', triCode: 'QBD' },
  '43': { fullName: 'Montreal Maroons', triCode: 'MMR' },
  '44': { fullName: 'New York Americans', triCode: 'NYA' },
  '45': { fullName: 'St. Louis Eagles', triCode: 'SLE' },
  '46': { fullName: 'Oakland Seals', triCode: 'OAK' },
  '47': { fullName: 'Atlanta Flames', triCode: 'AFM' },
  '48': { fullName: 'Kansas City Scouts', triCode: 'KCS' },
  '49': { fullName: 'Cleveland Barons', triCode: 'CLE' },
  '50': { fullName: 'Detroit Falcons', triCode: 'DFL' },
  '51': { fullName: 'Brooklyn Americans', triCode: 'BRK' },
  '52': { fullName: 'Winnipeg Jets', triCode: 'WPG' },
  '53': { fullName: 'Arizona Coyotes', triCode: 'ARI' },
  '54': { fullName: 'Vegas Golden Knights', triCode: 'VGK' },
  '55': { fullName: 'Seattle Kraken', triCode: 'SEA' },
  '56': { fullName: 'California Golden Seals', triCode: 'CGS' },
  '57': { fullName: 'Toronto Arenas', triCode: 'TAN' },
  '58': { fullName: 'Toronto St. Patricks', triCode: 'TSP' },
  '59': { fullName: 'Utah Hockey Club', triCode: 'UTA' },
  '68': { fullName: 'Utah Mammoth', triCode: 'UTA' },
  '70': { fullName: 'To be determined', triCode: 'TBD' },
  '99': { fullName: 'NHL', triCode: 'NHL' }
});

function normalizeOptionalString(value) {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

export function getTeamIdentityById(teamId) {
  const normalizedTeamId = normalizeOptionalString(teamId);
  if (!normalizedTeamId) {
    return null;
  }

  return NHL_TEAM_DIRECTORY_BY_ID[normalizedTeamId] ?? null;
}

export function getTeamDisplayNameById(teamId) {
  return getTeamIdentityById(teamId)?.fullName ?? null;
}

export { NHL_TEAM_DIRECTORY_BY_ID };
