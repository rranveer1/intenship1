import java.io.*;
import java.nio.file.*;
import java.util.*;

/**
 * StudentApp - a simple console program to manage student records.
 * Reads and writes to students.csv (same folder).
 *
 * Run:  javac StudentApp.java
 *       java StudentApp
 */
public class StudentApp {

    static final String CSV_FILE = "students.csv";

    public static void main(String[] args) throws IOException {
        Scanner sc = new Scanner(System.in);
        List<String[]> students = loadStudents();

        while (true) {
            System.out.println("\n===== Student Management =====");
            System.out.println("1. View all students");
            System.out.println("2. Add a student");
            System.out.println("3. Save and exit");
            System.out.print("Choose an option: ");

            String choice = sc.nextLine().trim();

            switch (choice) {
                case "1":
                    viewStudents(students);
                    break;
                case "2":
                    addStudent(sc, students);
                    break;
                case "3":
                    saveStudents(students);
                    System.out.println("Saved to " + CSV_FILE + ". Goodbye!");
                    return;
                default:
                    System.out.println("Invalid option, try again.");
            }
        }
    }

    static void viewStudents(List<String[]> students) {
        System.out.printf("%-4s %-20s %-10s %-18s %-6s%n", "ID", "Name", "Roll No", "Department", "Marks");
        for (String[] s : students) {
            System.out.printf("%-4s %-20s %-10s %-18s %-6s%n", s[0], s[1], s[2], s[3], s[4]);
        }
    }

    static void addStudent(Scanner sc, List<String[]> students) {
        int newId = students.size() + 1;
        System.out.print("Name: ");
        String name = sc.nextLine().trim();
        System.out.print("Roll No: ");
        String rollNo = sc.nextLine().trim();
        System.out.print("Department: ");
        String dept = sc.nextLine().trim();
        System.out.print("Marks (0-100): ");
        String marks = sc.nextLine().trim();

        students.add(new String[]{String.valueOf(newId), name, rollNo, dept, marks});
        System.out.println("Added " + name + ".");
    }

    static List<String[]> loadStudents() throws IOException {
        List<String[]> students = new ArrayList<>();
        Path path = Paths.get(CSV_FILE);
        if (!Files.exists(path)) return students;

        List<String> lines = Files.readAllLines(path);
        for (int i = 1; i < lines.size(); i++) { // skip header
            if (lines.get(i).isBlank()) continue;
            students.add(lines.get(i).split(",", -1));
        }
        return students;
    }

    static void saveStudents(List<String[]> students) throws IOException {
        try (BufferedWriter w = Files.newBufferedWriter(Paths.get(CSV_FILE))) {
            w.write("id,name,rollNo,department,marks\n");
            for (String[] s : students) {
                w.write(String.join(",", s) + "\n");
            }
        }
    }
}
