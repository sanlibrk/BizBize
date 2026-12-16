import type { Language } from './languages';

const labels=[
  ['tr','Görevler','{0} açık','Senin sıran','Partnerin bekleniyor','Tamamlananlar','Yüklü sohbet geçmişindeki tamamlanan görevler.','Henüz görev yok.','Sohbette göster','{0}/2 onay'],
  ['en','Tasks','{0} open','Your turn','Waiting for your partner','Completed','Completed tasks in loaded chat history.','No tasks yet.','Show in chat','{0}/2 approvals'],
  ['de','Aufgaben','{0} offen','Du bist dran','Warten auf deinen Partner','Abgeschlossen','Abgeschlossene Aufgaben im geladenen Chatverlauf.','Noch keine Aufgaben.','Im Chat anzeigen','{0}/2 Bestätigungen'],
  ['fr','Tâches','{0} en cours','À toi de jouer','En attente de ton partenaire','Terminées','Tâches terminées dans l’historique chargé.','Aucune tâche pour le moment.','Afficher dans la discussion','{0}/2 validations'],
  ['ru','Задачи','Открыто: {0}','Твоя очередь','Ожидаем партнёра','Завершённые','Завершённые задачи из загруженной истории чата.','Пока нет задач.','Показать в чате','Подтверждения: {0}/2'],
  ['ar','المهام','{0} مفتوحة','حان دورك','بانتظار شريكك','المكتملة','المهام المكتملة في سجل الدردشة المحمّل.','لا توجد مهام بعد.','عرض في الدردشة','{0}/2 موافقات'],
  ['it','Attività','{0} aperte','Tocca a te','In attesa del partner','Completate','Attività completate nella cronologia caricata.','Nessuna attività per ora.','Mostra nella chat','{0}/2 conferme'],
  ['es','Tareas','{0} abiertas','Tu turno','En espera de tu pareja','Completadas','Tareas completadas en el historial cargado.','Todavía no hay tareas.','Mostrar en el chat','{0}/2 aprobaciones'],
] as const;

export function taskBoardLabels(language:Language) {
  const [,title,count,yours,waiting,finished,loaded,empty,jump,approvals]=labels.find(row=>row[0]===language)??labels[0];
  return {title,yours,waiting,finished,loaded,empty,jump,count:(n:number)=>count.replace('{0}',String(n)),
    approvals:(n:number)=>approvals.replace('{0}',String(n))};
}
